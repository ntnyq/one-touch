import { createRaceRule } from '@one-touch/manager'
import type { GestureTrace } from '@one-touch/manager'
import { definePlugin, event } from '@one-touch/plugin'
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

it('passes nested plugin values and reinstalls only on changes', () => {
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
    options: {
      sensitivity: 0,
    },
  })
  controller.update({
    plugins,
    options: {
      sensitivity: 0,
    },
  })
  controller.update({
    plugins,
    options: {
      sensitivity: 3,
    },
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
  const updateThresholds = (thresholds: object) =>
    controller.update({
      plugins,
      options: {
        thresholds,
      },
    })

  updateThresholds({
    min: 2,
  })
  updateThresholds({
    min: 2,
  })
  updateThresholds({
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
    updateThresholds(instance)
    updateThresholds(instance)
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
      // @ts-expect-error Duplicate names are also rejected at runtime.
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

  function simulateDrag(handlers: typeof preset.binding.handlers) {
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

  simulateDrag(preset.binding.handlers)
  const current = events.splice(0)

  expect(current).toContain('panStart')
  expect(current).not.toContain('tap')
  const explicit =
    createPluginBinding<ReturnType<typeof createDefaultPlugins>>()

  explicit.update({
    ...options,
    plugins: createDefaultPlugins(),
  })
  simulateDrag(explicit.binding.handlers)
  expect(events.splice(0)).toStrictEqual(current)
  selected.update({
    ...options,
    plugins: [tap],
  })
  simulateDrag(selected.binding.handlers)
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
  const updateLevels = (levels: object | number) =>
    controller.update({
      plugins,
      options: {
        levels,
      },
    })
  const nested = {
    min: 1,
  }

  updateLevels({
    nested,
  })
  nested.min = 2
  updateLevels({
    nested,
  })
  expect(installed).toHaveLength(1)
  updateLevels({
    nested: {
      ...nested,
    },
  })
  expect(installed).toHaveLength(2)
  updateLevels({})
  updateLevels(0)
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

it('keeps equivalent pointer filters and detaches on signal abort', () => {
  const controller = createBinding()
  const listeners = new Map<string, (event: unknown) => void>()
  const signal = new AbortController()

  controller.binding.ref({
    style: {
      touchAction: 'auto',
    },
    addEventListener: listeners.set.bind(listeners),
    removeEventListener: listeners.delete.bind(listeners),
  })
  controller.update({
    pointerTypes: ['touch'],
    signal: signal.signal,
    preventClick: true,
  })
  listeners.get('touchstart')?.(start)
  const frame = controller.binding.gesture.getState()

  expect(frame).toBeDefined()
  controller.update({
    pointerTypes: ['touch'],
    signal: signal.signal,
    preventClick: true,
  })
  expect(controller.binding.gesture.getState()).toBe(frame)
  controller.update({
    pointerTypes: ['pen'],
    signal: signal.signal,
    preventClick: true,
  })
  expect(controller.binding.gesture.getState()).toBeUndefined()
  expect(listeners.has('touchstart')).toBe(false)
  signal.abort()
  expect(listeners.size).toBe(0)
  controller.dispose()
})

it('installs preset providers once and releases dependent subscriptions on replacement', () => {
  const listener = vi.fn<() => void>()
  const dispose = vi.fn<() => void>()
  const observer = definePlugin({
    name: 'observer',
    requires: ['tap'],
    events: [],
    setup({ subscribe, onDispose }) {
      subscribe('tap', listener)
      onDispose(dispose)

      return {}
    },
  })
  const plugins = [observer] as const
  const controller = createBinding<unknown, typeof plugins>()
  const { handlers } = controller.binding

  controller.update({
    plugins,
  })
  handlers.onTouchStart(start)
  controller.update({
    plugins,
    onTap: vi.fn<() => void>(),
  })
  handlers.onTouchEnd(end)
  expect(listener).toHaveBeenCalledTimes(1)
  expect(dispose).not.toHaveBeenCalled()
  controller.update({})
  expect(dispose).toHaveBeenCalledTimes(1)
  handlers.onTouchStart(start)
  handlers.onTouchEnd(end)
  expect(listener).toHaveBeenCalledTimes(1)
  controller.dispose()
})

it('retains pending subscriptions across installations and clears them on disposal', () => {
  const plugins = [createTap()] as const
  const controller = createPluginBinding<typeof plugins>()
  const { gesture, handlers } = controller.binding
  const tap = () => {
    handlers.onTouchStart(start)
    handlers.onTouchEnd(end)
  }
  const listener = vi.fn<() => void>()
  const once = vi.fn<() => void>()
  const stop = gesture.subscribe('tap', listener)

  gesture.once('tap', once)
  gesture.subscribe('tap', listener)()
  expect(gesture.extensions.tap).toBeUndefined()
  controller.update({
    plugins,
  })
  const first = gesture.extensions.tap

  expect(first).toBeDefined()
  controller.update({
    plugins: [createTap()],
  })
  expect(gesture.extensions.tap).not.toBe(first)
  tap()
  controller.update({
    plugins,
  })
  tap()
  expect(once).toHaveBeenCalledOnce()
  expect(listener).toHaveBeenCalledTimes(2)
  stop()
  stop()
  tap()
  expect(listener).toHaveBeenCalledTimes(2)
  gesture.once('tap', once)
  controller.dispose()
  expect(gesture.extensions.tap).toBeUndefined()
  controller.update({
    plugins,
  })
  tap()
  expect(once).toHaveBeenCalledOnce()
  gesture.destroy()
})

it('restores subscriptions when an optional registration returns', () => {
  const source = definePlugin({
    name: 'source',
    events: {
      sample: event<number>(),
    },
    setup({ emit }) {
      return {
        extension: {
          read: () => 3,
        },
        onStart: () => emit('sample', 3),
      }
    },
  })
  const plugins = [source] as const
  const controller = createBinding<unknown, typeof plugins>()
  const { gesture, handlers } = controller.binding
  const values: number[] = []

  controller.update({
    plugins,
  })
  gesture.subscribe('sample', value => values.push(value))
  controller.update({})
  expect(gesture.extensions.source).toBeUndefined()
  handlers.onTouchStart(start)
  controller.update({
    plugins,
  })
  expect(gesture.extensions.source?.read()).toBe(3)
  handlers.onTouchStart(start)
  expect(values).toStrictEqual([3])
  controller.dispose()
})

it('keeps plugin overrides independent from global controls across replacements', () => {
  const controller = createBinding()
  const { gesture, handlers } = controller.binding
  const listener = vi.fn<() => void>()
  const tap = () => {
    handlers.onTouchStart(start)
    handlers.onTouchEnd(end)
  }

  gesture.disable('tap')
  gesture.subscribe('tap', listener)
  controller.update({})
  tap()
  gesture.disable()
  gesture.enable()
  controller.update({
    pan: {
      threshold: 9,
    },
  })
  tap()
  expect(listener).not.toHaveBeenCalled()
  gesture.enable('tap')
  tap()
  expect(listener).toHaveBeenCalledOnce()
  controller.dispose()
})

it('patches a committed plugin without losing listeners or retaining obsolete extensions', () => {
  const source = definePlugin({
    name: 'source',
    defaults: {
      value: 2,
    },
    enabled: false,
    events: {
      sample: event<number>(),
    },
    setup({ emit, options, debug }) {
      return {
        extension: {
          read: () => options.value,
        },
        onStart() {
          debug('value', options.value)
          emit('sample', options.value)
        },
      }
    },
  })
  const plugins = [source] as const
  const controller = createPluginBinding<typeof plugins>()
  const { gesture, handlers } = controller.binding
  const values: number[] = []
  const traces: GestureTrace[] = []
  const trace = (entry: GestureTrace) => traces.push(entry)

  controller.update({
    plugins,
    trace,
  })
  const firstOptions = gesture.getPluginOptions('source')
  const first = gesture.extensions.source

  gesture.subscribe('sample', value => values.push(value))
  gesture.enable('source')
  gesture.updateOptions({
    source: {
      value: 5,
    },
  })
  expect(gesture.extensions.source).not.toBe(first)
  expect(gesture.extensions.source?.read()).toBe(5)
  expect(firstOptions?.resolved.value).toBe(2)
  expect(gesture.getPluginOptions('source')?.resolved.value).toBe(5)
  controller.update({
    plugins,
    trace,
  })
  handlers.onTouchStart(start)
  handlers.onTouchEnd(end)
  controller.update({
    plugins,
    trace,
    options: {
      source: {
        value: 8,
      },
    },
  })
  handlers.onTouchStart(start)
  expect(gesture.getPluginOptions('source')?.resolved.value).toBe(8)
  expect(values).toStrictEqual([5, 8])
  expect(
    traces.filter(entry => entry.kind === 'debug').map(entry => entry.value),
  ).toStrictEqual([5, 8])
  controller.dispose()
  gesture.updateOptions({
    source: {
      value: 10,
    },
  })
  expect(gesture.extensions.source).toBeUndefined()
})

it('forwards the lifecycle clock to explicit registrations', () => {
  const tap = createTap()
  const controller = createPluginBinding<readonly [typeof tap]>()
  const traces: GestureTrace[] = []

  controller.update({
    plugins: [tap],
    lifecycleNow: () => 0,
    trace: entry => traces.push(entry),
  })
  controller.dispose()
  expect(
    traces
      .filter(entry => entry.kind === 'lifecycle')
      .map(entry => entry.phase),
  ).toStrictEqual(['setup', 'destroy'])
})

it('queries only the mounted manager through stable methods across remounts', () => {
  const setup = vi.fn<() => { onFrame: () => void }>(() => ({
    onFrame() {},
  }))
  const source = definePlugin({
    name: 'meter',
    defaults: {
      value: 3,
    },
    resolveOptions(options) {
      return {
        total: options.value * 2,
      }
    },
    events: [],
    optional: ['absent'],
    setup,
  })
  const plugins = [source] as const
  const controller = createPluginBinding<typeof plugins>()
  const { gesture } = controller.binding

  function checkDetached() {
    expect(gesture.getPlugins()).toBeUndefined()
    expect(gesture.getDependencyGraph()).toBeUndefined()
    expect(gesture.getPluginOptions('meter')).toBeUndefined()
  }

  checkDetached()

  for (const value of [3, 5]) {
    controller.update({
      plugins,
      options: {
        meter: {
          value,
        },
      },
    })
    expect(gesture.getPlugins()?.map(plugin => plugin.name)).toStrictEqual([
      'meter',
    ])
    expect(gesture.getDependencyGraph()).toStrictEqual({
      nodes: ['meter'],
      edges: [
        {
          consumer: 'meter',
          provider: 'absent',
          required: false,
          installed: false,
        },
      ],
    })
    expect(gesture.getPluginOptions('meter')?.resolved.total).toBe(value * 2)
    // @ts-expect-error The preset is absent from the explicit tuple.
    expect(() => gesture.getPluginOptions('tap')).toThrow('Unknown plugin: tap')
    controller.dispose()
    checkDetached()
  }

  expect(setup).toHaveBeenCalledTimes(2)
})

it('keeps an optional plugin disabled across removal and reinstallation', () => {
  const sample = vi.fn<() => void>()
  const plugin = definePlugin({
    name: 'optional',
    events: [],
    setup() {
      return {
        onStart: sample,
      }
    },
  })
  const plugins = [plugin] as const
  const controller = createBinding<unknown, typeof plugins>()
  const { gesture, handlers } = controller.binding

  controller.update({
    plugins,
  })
  gesture.disable('optional')
  controller.update({})
  handlers.onTouchStart(start)
  handlers.onTouchEnd(end)
  controller.update({
    plugins,
  })
  handlers.onTouchStart(start)
  handlers.onTouchEnd(end)
  expect(sample).not.toHaveBeenCalled()
  gesture.enable('optional')
  handlers.onTouchStart(start)
  expect(sample).toHaveBeenCalledOnce()
  controller.dispose()
})

it('ignores late subscriptions and controls after permanent destruction', () => {
  const controller = createBinding()
  const { gesture, handlers } = controller.binding

  controller.update({})
  handlers.onTouchStart(start)
  gesture.destroy()
  const listener = vi.fn<() => void>()
  const stop = gesture.once('tap', listener)

  gesture.disable('tap')
  gesture.enable()
  controller.update({
    onTap: listener,
  })
  handlers.onTouchEnd(end)
  handlers.onTouchStart(start)
  handlers.onTouchEnd(end)
  expect(gesture.getPlugins()).toBeUndefined()
  expect(listener).not.toHaveBeenCalled()
  stop()
  controller.dispose()
})

it('compares selected names by membership and keeps the last valid installation', () => {
  const controller = createBinding()
  const { gesture, handlers } = controller.binding
  const only: ('tap' | 'pan')[] = ['tap', 'pan']
  const tap = vi.fn<() => void>()

  controller.update({
    only,
  })
  gesture.subscribe('tap', tap)
  handlers.onTouchStart(start)
  controller.update({
    only: ['pan', 'tap'],
  })
  expect(gesture.getState()).toBeDefined()
  only.push('pan')
  expect(() =>
    controller.update({
      only,
    }),
  ).toThrow('Duplicate')
  expect(gesture.getState()).toBeDefined()
  only.splice(0, 2)
  controller.update({
    only,
  })
  expect(gesture.getState()).toBeUndefined()
  expect(gesture.getDependencyGraph()?.nodes).toStrictEqual(['pan'])
  handlers.onTouchStart(start)
  handlers.onTouchEnd(end)
  expect(tap).not.toHaveBeenCalled()
  controller.update({
    only: [],
  })
  expect(gesture.getDependencyGraph()?.nodes).toStrictEqual([])
  controller.update({})
  expect(gesture.getPlugins()).toHaveLength(9)
  handlers.onTouchStart(start)
  handlers.onTouchEnd(end)
  expect(tap).toHaveBeenCalledOnce()
  controller.dispose()
})

it('restricts explicitly typed preset controllers to the requested callbacks', () => {
  const controller = createBinding<unknown, readonly [], readonly ['pan']>()

  controller.update({
    only: ['pan'],
    onPan: frame => frame.movement.x.toFixed(),
  })
  expect(controller.binding.gesture.getDependencyGraph()?.nodes).toStrictEqual([
    'pan',
  ])

  function invalid() {
    controller.update({
      only: ['pan'],
      // @ts-expect-error A pan-only binding excludes tap.
      onTap: () => {},
    })
  }

  expect(invalid).toBeTypeOf('function')
  controller.dispose()
})

it('recomputes native actions across preset replacements and ref changes', () => {
  const controller = createBinding()
  const target = {
    style: {
      touchAction: 'pan-x',
    },
    addEventListener: vi.fn<() => void>(),
    removeEventListener: vi.fn<() => void>(),
  }
  const next = {
    ...target,
    style: {
      touchAction: 'auto',
    },
  }

  controller.binding.ref(target)
  controller.update({
    only: ['pan'],
    pan: {
      axis: 'x',
    },
    touchAction: 'compute',
  })
  expect(target.style.touchAction).toBe('pan-y pinch-zoom')
  controller.binding.gesture.disable('pan')
  expect(target.style.touchAction).toBe('auto')
  controller.update({
    only: ['pan', 'tap'],
    pan: {
      axis: 'y',
    },
    touchAction: 'compute',
  })
  expect(target.style.touchAction).toBe('manipulation')
  controller.binding.gesture.enable('pan')
  expect(target.style.touchAction).toBe('pan-x pinch-zoom')
  controller.binding.ref(next)
  expect(target.style.touchAction).toBe('pan-x')
  expect(next.style.touchAction).toBe('pan-x pinch-zoom')
  controller.update({
    only: ['tap'],
    touchAction: 'none',
  })
  expect(next.style.touchAction).toBe('none')
  controller.dispose()
  expect(next.style.touchAction).toBe('auto')
})

it('keeps active input when switching between omitted and explicit full presets', () => {
  const controller = createBinding()
  const { gesture, handlers } = controller.binding
  const tap = vi.fn<() => void>()

  controller.update({})
  handlers.onTouchStart(start)
  const frame = gesture.getState()

  controller.update({
    only: [
      'multiTouch',
      'transform',
      'rotate',
      'pinch',
      'swipe',
      'pan',
      'longPress',
      'tap',
      'twoFingerPan',
    ],
  })
  expect(gesture.getState()).toBe(frame)
  controller.update({
    onTap: tap,
  })
  handlers.onTouchEnd(end)
  expect(tap).toHaveBeenCalledOnce()
  controller.dispose()
})
