import { definePlugin } from '@one-touch/plugin'
import { expect, it, vi } from 'vitest'
import { createManager } from '../src/index.ts'

it('observes restrictions from custom setup without evaluating frame predicates', () => {
  const apply = vi.fn<() => boolean>(() => true)
  const plugin = definePlugin({
    name: 'surface',
    events: [],
    enabled: false,
    apply,
    defaults: {
      zoom: true,
    },
    setup({ options }) {
      return {
        blockNative: {
          pinchZoom: options.zoom,
        },
        onFrame: () => {},
      }
    },
  })
  const manager = createManager({
    plugins: [plugin],
  })
  const listener = vi.fn<() => void>()
  const stop = manager.observeNativeBehavior(listener)

  expect(listener).toHaveBeenLastCalledWith(
    expect.objectContaining({
      pinchZoom: false,
    }),
  )
  manager.enable('surface')
  expect(listener).toHaveBeenLastCalledWith(
    expect.objectContaining({
      pinchZoom: true,
    }),
  )
  manager.updateOptions({
    surface: {
      zoom: false,
    },
  })
  expect(listener).toHaveBeenLastCalledWith(
    expect.objectContaining({
      pinchZoom: false,
    }),
  )
  expect(apply).not.toHaveBeenCalled()
  stop()
  manager.disable()
  expect(listener).toHaveBeenCalledTimes(3)
  manager.destroy()
})

it('keeps the newest policy when an observer changes enablement while notifying', () => {
  const plugin = definePlugin({
    name: 'track',
    events: [],
    setup() {
      return {
        blockNative: {
          panX: true,
        },
        onFrame: () => {},
      }
    },
  })
  const manager = createManager({
    plugins: [plugin],
  })
  const seen: boolean[] = []

  const first = vi.fn<() => void>()

  manager.observeNativeBehavior(first)
  first.mockImplementationOnce(() => {
    manager.enable('track')
  })
  manager.observeNativeBehavior(blocked => seen.push(blocked.panX === true))
  manager.disable('track')
  expect(seen).toStrictEqual([true, true])
  manager.destroy()
})

it('updates later observers when an earlier observer fails', () => {
  const plugin = definePlugin({
    name: 'track',
    events: [],
    setup() {
      return {
        blockNative: {
          panY: true,
        },
        onFrame: () => {},
      }
    },
  })
  const manager = createManager({
    plugins: [plugin],
  })
  const listener = vi.fn<() => void>()

  const first = vi.fn<() => void>()

  manager.observeNativeBehavior(first)
  first.mockImplementationOnce(() => {
    throw new Error('observer failure')
  })
  manager.observeNativeBehavior(listener)
  expect(() => manager.disable()).toThrow('observer failure')
  expect(listener).toHaveBeenLastCalledWith(
    expect.objectContaining({
      panY: false,
    }),
  )
  manager.destroy()
})

function createFailingManager() {
  const reset = vi.fn<() => void>()
  const destroy = vi.fn<() => void>()
  const plugin = definePlugin({
    name: 'drag',
    events: [],
    defaults: {
      horizontal: true,
    },
    setup({ options }) {
      return {
        blockNative: {
          panX: options.horizontal,
        },
        onFrame() {},
        reset,
        destroy,
      }
    },
  })
  const manager = createManager({
    plugins: [plugin],
  })
  const seen: boolean[] = []
  const observer = vi.fn<() => void>()

  manager.observeNativeBehavior(observer)
  observer.mockImplementationOnce(() => {
    throw new Error('observer')
  })
  manager.observeNativeBehavior(blocked => seen.push(blocked.panX === true))

  return {
    manager,
    seen,
    reset,
    destroy,
  }
}

it('publishes a pause without masking an earlier reset failure', () => {
  const { manager, seen, reset } = createFailingManager()
  const failure = new Error('reset')

  reset.mockImplementationOnce(() => {
    throw failure
  })
  expect(() => manager.disable()).toThrow(failure)
  expect(seen).toStrictEqual([true, false])
  manager.destroy()
})

it('publishes a committed replacement without masking the old disposal failure', () => {
  const { manager, seen, destroy } = createFailingManager()
  const failure = new Error('destroy')

  destroy.mockImplementationOnce(() => {
    throw failure
  })
  expect(() =>
    manager.updateOptions({
      drag: {
        horizontal: false,
      },
    }),
  ).toThrow(failure)
  expect(seen).toStrictEqual([true, false])
  manager.destroy()
})
