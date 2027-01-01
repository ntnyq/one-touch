import { createRaceRule } from '@one-touch/manager'
import { definePlugin } from '@one-touch/plugin'
import { createTestClock } from '@one-touch/test-utils'
import { createMiniProgramDriver } from '@one-touch/test-utils/miniprogram'
import { createLongPress, createTap } from 'one-touch/recognizers'
import { expect, it, vi } from 'vitest'
import { createBinding, createPluginBinding } from '../src/index.ts'

const setupFailure = new Error('setup')

function createTarget() {
  return {
    style: {
      touchAction: 'auto',
    },
    addEventListener() {},
    removeEventListener() {},
  }
}

it.each([
  {
    phase: 'registration',
    rules: [createRaceRule('pan', 'pan')],
    delay: 300,
    matches: (error: unknown) => String(error).includes('repeated recognizer'),
    cleanups: 0,
  },
  {
    phase: 'resolveOptions',
    rules: [],
    delay: -1,
    matches: (error: unknown) => error instanceof RangeError,
    cleanups: 0,
  },
  {
    phase: 'setup',
    rules: [],
    delay: 300,
    matches: (error: unknown) => error === setupFailure,
    cleanups: 1,
  },
])(
  'keeps the original long press deadline when $phase fails',
  ({ rules, delay, matches, cleanups }) => {
    const clock = createTestClock()
    const pending = vi.fn<() => void>()
    const cleanup = vi.fn<() => void>(() => {
      throw new Error('cleanup')
    })
    const probe = definePlugin({
      name: 'probe',
      events: [],
      setup({ schedule, onDispose }) {
        schedule(10, pending)
        onDispose(cleanup)

        throw setupFailure
      },
    })
    const controller = createBinding<unknown, readonly [typeof probe]>()
    const { gesture, handlers } = controller.binding
    const driver = createMiniProgramDriver(handlers, clock)
    const times: number[] = []
    const original = vi.fn<() => void>()
    const rejected = vi.fn<() => void>()
    const options = {
      clock,
      longPress: {
        delay: 300,
      },
      onLongPress: original,
    }

    controller.update(options)
    gesture.subscribe('longPress', () => times.push(clock.getTime()))
    const once = vi.fn<() => void>()

    gesture.once('longPress', once)
    driver.press()
    driver.advance(200)
    const frame = gesture.getState()
    const inventory = gesture.getPlugins()
    const graph = gesture.getDependencyGraph()
    const settings = gesture.getPluginOptions('longPress')
    const extension = gesture.extensions.longPress
    const update = () =>
      controller.update({
        ...options,
        plugins: [probe],
        longPress: {
          delay,
        },
        rules,
        onLongPress: rejected,
      })

    expect(update).toThrow(expect.toSatisfy(matches))
    expect(cleanup).toHaveBeenCalledTimes(cleanups)
    expect(gesture.getPlugins()).toStrictEqual(inventory)
    expect(gesture.getDependencyGraph()).toStrictEqual(graph)
    expect(gesture.getPluginOptions('longPress')).toStrictEqual(settings)
    expect(settings?.resolved.delay).toBe(300)
    expect(gesture.getState()).toBe(frame)
    expect(gesture.extensions.longPress).toBe(extension)
    expect(extension?.isPending()).toBe(true)
    expect(clock.getPendingCount()).toBe(1)
    driver.advance(99)
    expect(times).toStrictEqual([])
    driver.advance(1)
    expect(times).toStrictEqual([300])
    expect(original).toHaveBeenCalledOnce()
    expect(once).toHaveBeenCalledOnce()
    expect(rejected).not.toHaveBeenCalled()
    expect(pending).not.toHaveBeenCalled()
    controller.update(options)
    expect(gesture.extensions.longPress).toBe(extension)
    controller.dispose()
    driver.destroy()
  },
)

it('retries identical settings and transfers only live subscriptions once', () => {
  const clock = createTestClock()
  const fail = vi.fn<() => void>().mockImplementationOnce(() => {
    throw new Error('retry')
  })
  const probe = definePlugin({
    name: 'probe',
    events: [],
    setup() {
      fail()

      return {
        onFrame() {},
      }
    },
  })
  const plugins = [probe] as const
  const controller = createBinding<unknown, typeof plugins>()
  const { gesture, handlers } = controller.binding
  const driver = createMiniProgramDriver(handlers, clock)
  const consumed = vi.fn<() => void>()
  const pending = vi.fn<() => void>()
  const listener = vi.fn<() => void>()
  const stopped = vi.fn<() => void>()
  const next = {
    clock,
    plugins,
  }

  controller.update({
    clock,
  })
  const initial = gesture.getPlugins()
  const first = gesture.extensions.tap

  gesture.once('tap', consumed)
  driver.tap()
  gesture.once('tap', pending)
  const stop = gesture.subscribe('tap', stopped)
  const unsubscribe = gesture.subscribe('tap', listener)
  const hold = vi.fn<() => void>()

  gesture.subscribe('longPress', hold)
  driver.press()
  expect(() => controller.update(next)).toThrow('retry')
  expect(clock.getPendingCount()).toBe(1)
  stop()
  controller.update(next)
  expect(gesture.getPlugins()?.at(-1)?.name).toBe('probe')
  expect(gesture.getDependencyGraph()?.nodes.at(-1)).toBe('probe')
  expect(initial?.map(plugin => plugin.name)).not.toContain('probe')
  expect(gesture.extensions.tap).not.toBe(first)
  expect(clock.getPendingCount()).toBe(0)
  driver.advance(500)
  expect(hold).not.toHaveBeenCalled()
  driver.release()
  driver.tap()
  unsubscribe()
  driver.tap()
  expect(consumed).toHaveBeenCalledOnce()
  expect(pending).toHaveBeenCalledOnce()
  expect(listener).toHaveBeenCalledOnce()
  expect(stopped).not.toHaveBeenCalled()
  expect(fail).toHaveBeenCalledTimes(2)
  controller.dispose()
  driver.destroy()
})

it('can retry a first installation and dispose after a failed replacement', () => {
  const clock = createTestClock()
  const plugins = [createLongPress()] as const
  const controller = createPluginBinding<typeof plugins>()
  const { gesture, handlers } = controller.binding
  const driver = createMiniProgramDriver(handlers, clock)
  const listener = vi.fn<() => void>()
  const invalid = () =>
    controller.update({
      clock,
      plugins,
      options: {
        longPress: {
          delay: -1,
        },
      },
    })

  gesture.subscribe('longPress', listener)
  expect(invalid).toThrow(RangeError)
  expect(gesture.extensions.longPress).toBeUndefined()
  controller.update({
    clock,
    plugins,
  })
  driver.press()
  expect(invalid).toThrow(RangeError)
  expect(clock.getPendingCount()).toBe(1)
  controller.dispose()
  expect(clock.getPendingCount()).toBe(0)
  driver.advance(500)
  driver.release()
  controller.update({
    clock,
    plugins,
  })
  driver.press()
  driver.advance(500)
  expect(listener).not.toHaveBeenCalled()
  controller.dispose()
  driver.destroy()
})

it('keeps committed callbacks and registrations when the same options object is edited', () => {
  const tap = createTap()
  const plugins: (typeof tap | ReturnType<typeof createLongPress>)[] = [tap]
  const controller = createPluginBinding<typeof plugins>()
  const { gesture, handlers } = controller.binding
  const driver = createMiniProgramDriver(handlers)
  const onInput = vi.fn<() => void>()
  const trace = vi.fn<() => void>()
  const rejected = vi.fn<() => void>()
  const options = {
    plugins,
    onInput,
    trace,
  }

  controller.update(options)
  plugins.splice(0, 1, createLongPress(), createLongPress())
  options.trace = rejected
  options.onInput = rejected
  expect(() => controller.update(options)).toThrow('duplicate plugin')
  const listener = vi.fn<() => void>()

  gesture.subscribe('tap', listener)
  driver.tap()
  expect(listener).toHaveBeenCalledOnce()
  expect(onInput).toHaveBeenCalledTimes(2)
  expect(trace).toHaveBeenCalled()
  expect(rejected).not.toHaveBeenCalled()
  controller.dispose()
  driver.destroy()
})

it('keeps the replacement usable when the old disposal throws', () => {
  const failure = new Error('old manager')
  const probe = definePlugin({
    name: 'probe',
    events: [],
    setup({ onDispose }) {
      onDispose(() => {
        throw failure
      })

      return {
        onFrame() {},
      }
    },
  })
  const controller = createBinding<unknown, readonly [typeof probe]>()
  const { gesture, handlers } = controller.binding
  const driver = createMiniProgramDriver(handlers)
  const listener = vi.fn<() => void>()

  controller.update({
    plugins: [probe],
  })
  gesture.once('tap', listener)
  expect(() => controller.update({})).toThrow(
    expect.toSatisfy(error => error === failure),
  )
  driver.tap()
  expect(listener).toHaveBeenCalledOnce()
  controller.dispose()
  driver.destroy()
})

it('preserves enabled state and the first error if restoring overrides fails', () => {
  const failure = new Error('reset')
  const cleanup = vi.fn<() => void>(() => {
    throw new Error('cleanup')
  })
  const probe = definePlugin({
    name: 'probe',
    events: [],
    setup({ onDispose, onReset }) {
      onDispose(cleanup)
      onReset(() => {
        throw failure
      })

      return {
        onFrame() {},
      }
    },
  })
  const controller = createBinding<unknown, readonly [typeof probe]>()
  const { gesture, handlers } = controller.binding
  const driver = createMiniProgramDriver(handlers)
  const listener = vi.fn<() => void>()

  controller.update({})
  gesture.disable('tap')
  gesture.subscribe('tap', listener)
  const extension = gesture.extensions.tap

  expect(() =>
    controller.update({
      plugins: [probe],
    }),
  ).toThrow(expect.toSatisfy(error => error === failure))
  expect(gesture.extensions.tap).toBe(extension)
  expect(cleanup).toHaveBeenCalledOnce()
  driver.tap()
  controller.update({
    pan: {
      threshold: 10,
    },
  })
  driver.tap()
  expect(listener).not.toHaveBeenCalled()
  gesture.enable('tap')
  driver.tap()
  expect(listener).toHaveBeenCalledOnce()
  controller.dispose()
  driver.destroy()
})

it('binds the element selected during setup when the replacement succeeds', () => {
  const first = createTarget()
  const second = createTarget()
  const probe = definePlugin({
    name: 'probe',
    events: [],
    setup() {
      controller.binding.ref(second)

      return {
        onFrame() {},
      }
    },
  })
  const controller = createBinding<unknown, readonly [typeof probe]>()

  controller.binding.ref(first)
  controller.update({
    touchAction: 'pan-y',
  })
  controller.update({
    plugins: [probe],
    touchAction: 'none',
  })
  expect(first.style.touchAction).toBe('auto')
  expect(second.style.touchAction).toBe('none')
  controller.dispose()
  expect(second.style.touchAction).toBe('auto')
})

it('discards an installation if setup unmounts the binding', () => {
  const clock = createTestClock()
  const disposed = vi.fn<() => void>()
  const probe = definePlugin({
    name: 'probe',
    events: [],
    setup({ onDispose, schedule }) {
      schedule(10, () => {})
      onDispose(disposed)
      controller.dispose()

      return {
        onFrame() {},
      }
    },
  })
  const controller = createBinding<unknown, readonly [typeof probe]>()

  controller.update({})
  controller.update({
    clock,
    plugins: [probe],
  })
  expect(disposed).toHaveBeenCalledOnce()
  expect(clock.getPendingCount()).toBe(0)
  expect(controller.binding.gesture.extensions.tap).toBeUndefined()
  controller.update({})
  expect(controller.binding.gesture.extensions.tap).toBeDefined()
  controller.dispose()
})
