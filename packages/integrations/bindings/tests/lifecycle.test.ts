import { createRaceRule } from '@one-touch/manager'
import type { GestureTrace } from '@one-touch/manager'
import { definePlugin } from '@one-touch/plugin'
import { createTestClock } from '@one-touch/test-utils'
import { createMiniProgramDriver } from '@one-touch/test-utils/miniprogram'
import { createDefaultPlugins, createTap } from 'one-touch/recognizers'
import { expect, it, vi } from 'vitest'
import { createPluginBinding, createBinding } from '../src/index.ts'

const touch = {
  identifier: 0,
  clientX: 4,
  clientY: 7,
}
const start = {
  timeStamp: 0,
  touches: [touch],
  changedTouches: [touch],
}
const end = {
  ...start,
  timeStamp: 20,
  touches: [],
}

it('keeps live sessions across callback and equivalent rule updates', () => {
  const clock = createTestClock()
  const controller = createBinding()
  const { handlers, gesture } = controller.binding
  const first = vi.fn<() => void>()
  const second = vi.fn<() => void>()

  controller.update({
    clock,
    onLongPress: first,
    rules: [createRaceRule('longPress', 'pan')],
  })
  const driver = createMiniProgramDriver(handlers, clock)

  driver.press({
    id: 0,
    x: 4,
    y: 7,
  })
  const frame = gesture.getState()

  controller.update({
    clock,
    onLongPress: second,
    rules: [createRaceRule('longPress', 'pan')],
  })
  expect(gesture.getState()).toBe(frame)
  driver.advance(500)
  expect(first).not.toHaveBeenCalled()
  expect(second).toHaveBeenCalledOnce()
  controller.dispose()
  driver.destroy()
  expect(handlers.onTouchStart(start)).toBeUndefined()
})

it('resets on threshold changes, supports a fresh mount and honors permanent destruction', () => {
  const controller = createBinding()
  const { gesture, handlers } = controller.binding
  const tap = vi.fn<() => void>()
  const options = {
    tap: {
      maxDuration: 10,
    },
    onTap: tap,
  }

  controller.update(options)
  handlers.onTouchStart(start)
  options.tap.maxDuration = 30
  controller.update(options)
  expect(handlers.onTouchEnd(end)).toBeUndefined()
  controller.dispose()
  controller.update(options)
  handlers.onTouchStart(start)
  handlers.onTouchEnd(end)
  expect(tap).toHaveBeenCalledOnce()
  gesture.destroy()
  controller.update(options)
  expect(handlers.onTouchStart(start)).toBeUndefined()
})

it('initializes custom plugins on commit and releases them once per mount', () => {
  const destroy = vi.fn<() => void>()
  const setup = vi.fn<() => { onFrame: () => void; destroy: () => void }>(
    () => ({
      onFrame() {},
      destroy,
    }),
  )
  const plugin = definePlugin({
    name: 'trace',
    events: [],
    setup,
  })
  const controller = createBinding<unknown, readonly [typeof plugin]>()

  expect(setup).not.toHaveBeenCalled()
  controller.update({
    plugins: [plugin],
  })
  controller.update({
    plugins: [plugin],
  })
  expect(setup).toHaveBeenCalledOnce()
  controller.binding.handlers.onTouchStart(start)
  controller.update({
    plugins: [
      {
        ...plugin,
      },
    ],
  })
  expect(controller.binding.gesture.getState()).toBeUndefined()
  expect(setup).toHaveBeenCalledTimes(2)
  controller.dispose()
  controller.dispose()
  expect(destroy).toHaveBeenCalledTimes(2)
})

it('preserves disabled input across changes to recognizer settings', () => {
  const controller = createBinding()
  const { gesture, handlers } = controller.binding

  controller.update({})
  gesture.disable()
  controller.update({
    pan: {
      threshold: 12,
    },
  })
  expect(handlers.onTouchStart(start)).toBeUndefined()
  gesture.enable()
  expect(handlers.onTouchStart(start)?.isFirst).toBe(true)
  controller.dispose()
})

declare module '@one-touch/plugin' {
  interface GestureOptionsMap {
    sensitivity: number
    levels: object | number
    thresholds: object
  }
}

it('passes top-level plugin values and reinstalls only on changes', () => {
  const values: (number | undefined)[] = []
  const plugin = definePlugin({
    name: 'sensitivity',
    events: [],
    setup({ options }) {
      values.push(options)

      return {
        onFrame() {},
      }
    },
  })
  const plugins = [plugin] as const
  const controller = createBinding<unknown, typeof plugins>()

  controller.update({
    plugins,
    sensitivity: 0,
  })
  controller.update({
    plugins,
    sensitivity: 0,
  })
  controller.update({
    plugins,
    sensitivity: 3,
  })
  controller.dispose()
  expect(values).toStrictEqual([0, 3])
})

it('compares plain plugin options by field and other objects by reference', () => {
  class Thresholds {
    min = 3
  }

  const installed: (object | undefined)[] = []
  const plugin = definePlugin({
    name: 'thresholds',
    events: [],
    setup({ options }) {
      installed.push(options)

      return {
        onFrame() {},
      }
    },
  })
  const plugins = [plugin] as const
  const controller = createBinding<unknown, typeof plugins>()
  const update = (thresholds: object) =>
    controller.update({
      plugins,
      thresholds,
    })

  update({
    min: 2,
  })
  update({
    min: 2,
  })
  update({
    min: 3,
  })
  expect(installed).toHaveLength(2)

  const instances = [
    new Map([['min', 2]]),
    new Map([['min', 3]]),
    new Set([3]),
    new Set([3]),
    new Thresholds(),
    new Thresholds(),
  ]

  for (const instance of instances) {
    update(instance)
    update(instance)
    expect(installed.at(-1)).toBe(instance)
  }

  expect(installed).toHaveLength(2 + instances.length)
  controller.dispose()
})

it('updates trace callbacks while keeping the current gesture and injected timer', () => {
  const controller = createBinding()
  const cancel = vi.fn<() => void>()
  const clock = {
    getTime: () => 0,
    schedule: () => cancel,
  }
  const first: string[] = []
  const second: string[] = []
  const onLongPress = vi.fn<() => void>()

  controller.update({
    clock,
    onLongPress,
    trace: entry => first.push(entry.kind),
  })
  const driver = createMiniProgramDriver(controller.binding.handlers)

  driver.press({
    id: 0,
    x: 4,
    y: 7,
  })
  controller.update({
    clock,
    onLongPress,
    trace: entry => second.push(entry.kind),
  })
  driver.advance(20)
  driver.release(0)
  driver.destroy()
  controller.dispose()
  expect(first).toStrictEqual(['input', 'event'])
  expect(second[0]).toBe('input')
  expect(second.at(-1)).toBe('destroy')
  expect(cancel).toHaveBeenCalledOnce()
})

it('retains contacts for a stable mapper and resets on coordinate changes', () => {
  const controller = createBinding()
  const { handlers, gesture } = controller.binding
  const mapPoint = vi.fn<() => { x: number; y: number }>().mockReturnValue({
    x: 10,
    y: 30,
  })

  controller.update({
    mapPoint,
  })
  handlers.onTouchStart(start)
  controller.update({
    mapPoint,
    onTap: () => {},
  })
  expect(gesture.getState()?.center).toStrictEqual({
    x: 10,
    y: 30,
  })
  controller.update({
    mapPoint() {
      return {
        x: 20,
        y: 40,
      }
    },
  })
  expect(gesture.getState()).toBeUndefined()
  expect(handlers.onTouchStart(start)?.center.x).toBe(20)
  controller.dispose()
})

it('isolates explicit registrations and reinstalls only for new plugin identities', () => {
  const tap = createTap()
  const first = createPluginBinding<readonly [typeof tap]>()
  const second = createPluginBinding<readonly [typeof tap]>()
  const onTap = vi.fn<() => void>()

  first.update({
    plugins: [tap],
  })
  second.update({
    plugins: [tap],
    onTap,
  })
  first.binding.handlers.onTouchStart(start)
  first.update({
    plugins: [tap],
    onTap,
  })
  second.binding.handlers.onTouchEnd(end)
  expect(onTap).not.toHaveBeenCalled()
  first.binding.handlers.onTouchEnd(end)
  expect(onTap).toHaveBeenCalledOnce()
  first.binding.handlers.onTouchStart(start)
  first.update({
    plugins: [createTap()],
    onTap,
  })
  first.binding.handlers.onTouchEnd(end)
  expect(onTap).toHaveBeenCalledOnce()
  first.dispose()
  second.dispose()
  const duplicate = createPluginBinding<readonly [typeof tap, typeof tap]>()

  expect(() =>
    duplicate.update({
      plugins: [tap, tap],
    }),
  ).toThrow('duplicate plugin: tap')
  duplicate.dispose()
})

function recordEvents(events: string[]) {
  return (entry: GestureTrace) => {
    if (entry.kind === 'event') {
      events.push(entry.event)
    }
  }
}

it('preserves preset ordering and only runs Tap when explicitly requested', () => {
  const tap = createTap()
  const selected = createPluginBinding<readonly [typeof tap]>()
  const preset = createBinding()
  const events: string[] = []
  const options = {
    trace: recordEvents(events),
    onTap: () => {},
  }

  preset.update(options)
  const moved = {
    ...touch,
    clientX: 13,
  }

  function drag(handlers: typeof preset.binding.handlers) {
    handlers.onTouchStart(start)
    handlers.onTouchMove({
      touches: [moved],
      changedTouches: [moved],
      timeStamp: 10,
    })
    handlers.onTouchEnd({
      ...end,
      changedTouches: [moved],
    })
  }

  drag(preset.binding.handlers)
  const current = events.splice(0)

  expect(current).toContain('panStart')
  expect(current).not.toContain('tap')
  const explicit =
    createPluginBinding<ReturnType<typeof createDefaultPlugins>>()

  explicit.update({
    ...options,
    plugins: createDefaultPlugins(),
  })
  drag(explicit.binding.handlers)
  expect(events.splice(0)).toStrictEqual(current)
  selected.update({
    ...options,
    plugins: [tap],
  })
  drag(selected.binding.handlers)
  expect(events).toStrictEqual(['tap'])
  selected.dispose()
  explicit.dispose()
  preset.dispose()
})

it('retries a failed attachment and destroys plugins after detach errors', () => {
  const failure = new Error('detach')
  const target = {
    style: {
      touchAction: 'auto',
    },
    addEventListener: vi.fn<() => void>().mockImplementationOnce(() => {
      throw new Error('register')
    }),
    removeEventListener() {
      throw failure
    },
  }
  const destroy = vi.fn<() => void>(() => {
    throw new Error('destroy')
  })

  const plugin = definePlugin({
    name: 'probe',
    events: [],
    setup() {
      return {
        onFrame() {},
        destroy,
      }
    },
  })
  const controller = createPluginBinding<readonly [typeof plugin]>()

  controller.update({
    plugins: [plugin],
  })
  expect(() => controller.binding.ref(target)).toThrow('register')
  controller.binding.ref(target)
  expect(target.addEventListener).toHaveBeenCalledTimes(5)
  expect(controller.dispose).toThrow(
    expect.toSatisfy(error => error === failure),
  )
  expect(destroy).toHaveBeenCalledOnce()
  controller.dispose()
})

it('compares nested settings by identity and distinguishes empty objects from zero', () => {
  const installed: unknown[] = []
  const plugin = definePlugin({
    name: 'levels',
    events: [],
    setup({ options }) {
      installed.push(options)

      return {
        onFrame() {},
      }
    },
  })
  const plugins = [plugin] as const
  const controller = createPluginBinding<typeof plugins>()
  const update = (levels: object | number) =>
    controller.update({
      plugins,
      levels,
    })
  const nested = {
    min: 1,
  }

  update({
    nested,
  })
  nested.min = 2
  update({
    nested,
  })
  expect(installed).toHaveLength(1)
  update({
    nested: {
      ...nested,
    },
  })
  expect(installed).toHaveLength(2)
  update({})
  update(0)
  expect(installed.slice(2)).toStrictEqual([{}, 0])
  controller.dispose()
})

it('retains double tap matching settings alongside explicit tap options', () => {
  const clock = createTestClock()
  const controller = createBinding()
  const onSingleTap = vi.fn<() => void>()

  controller.update({
    clock,
    tap: {
      tolerance: 2,
    },
    doubleTap: {
      interval: 30,
    },
    onSingleTap,
  })
  controller.binding.handlers.onTouchStart(start)
  controller.binding.handlers.onTouchEnd(end)
  clock.advance(29)
  expect(onSingleTap).not.toHaveBeenCalled()
  clock.advance(1)
  expect(onSingleTap).toHaveBeenCalledOnce()
  controller.dispose()
})
