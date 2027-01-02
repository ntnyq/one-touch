import { definePlugin } from '@one-touch/plugin'
import { createTestClock, createInput } from '@one-touch/test-utils'
import { expect, it, vi } from 'vitest'
import { createManager } from '../src/index.ts'

const point = {
  id: 1,
  x: 1,
  y: 1,
}
const start = createInput('start', {
  points: [point],
})

function createDelayedPlugin(run: () => void) {
  return definePlugin({
    name: 'delayed',
    events: [],
    defaults: {
      delay: 10,
    },
    setup({ schedule, options }) {
      const enqueue = () => schedule(options.delay, run)

      enqueue()

      return {
        extension: {
          enqueue,
        },
        onStart: enqueue,
      }
    },
  })
}

it('blocks plugin timers while disabled, including during reinstallation', () => {
  const clock = createTestClock()
  const run = vi.fn<() => void>()
  const plugin = createDelayedPlugin(run)
  const manager = createManager({
    plugins: [plugin],
    clock,
  })

  expect(clock.getPendingCount()).toBe(1)
  manager.disable()
  expect(clock.getPendingCount()).toBe(0)
  manager.updateOptions({
    delayed: {
      delay: 20,
    },
  })
  expect(clock.getPendingCount()).toBe(0)
  manager.extensions.delayed.enqueue()
  expect(clock.getPendingCount()).toBe(0)
  manager.enable()
  clock.advance(20)
  expect(run).not.toHaveBeenCalled()
  manager.feed(start)
  clock.advance(20)
  expect(run).toHaveBeenCalledOnce()
  manager.destroy()
})

it.each([
  {
    name: undefined,
    isFirst: undefined,
  },
  {
    name: 'delayed',
    isFirst: true,
  },
] as const)(
  'drops replacement timers when cancellation calls disable($name)',
  ({ name, isFirst }) => {
    const clock = createTestClock()
    const run = vi.fn<() => void>()
    const plugin = createDelayedPlugin(run)
    const onInput = vi.fn<() => void>()
    const manager = createManager({
      plugins: [plugin],
      clock,
      onInput,
    })

    manager.feed(start)
    onInput.mockImplementationOnce(() => manager.disable(name))
    manager.updateOptions({
      delayed: {
        delay: 20,
      },
    })
    expect(clock.getPendingCount()).toBe(0)
    expect(manager.feed(start)?.isFirst).toBe(isFirst)
    expect(clock.getPendingCount()).toBe(0)
    manager.enable(name)
    clock.advance(20)
    expect(run).not.toHaveBeenCalled()
    manager.destroy()
  },
)

it('checks every name, event and version before setup', () => {
  const setup = vi.fn<() => { onFrame: () => void }>(() => ({
    onFrame() {},
  }))
  const first = definePlugin({
    name: 'first',
    events: ['tap'],
    setup,
  })
  const second = {
    ...first,
    name: 'second',
  }

  expect(() =>
    createManager({
      // @ts-expect-error A registration name can occur only once.
      plugins: [first, first],
    }),
  ).toThrow('first')
  expect(() =>
    createManager({
      // @ts-expect-error Both plugins declare tap.
      plugins: [first, second],
    }),
  ).toThrow('tap')
  expect(() =>
    createManager({
      plugins: [
        first,
        {
          ...second,
          // @ts-expect-error simulate an incompatible runtime
          protocol: 2,
        },
      ],
    }),
  ).toThrow('second: protocol 2, expected 1')
  expect(() =>
    createManager({
      // @ts-expect-error The session owns onInput.
      plugins: [
        {
          ...first,
          events: ['input'],
        },
      ],
    }),
  ).toThrow('input')
  expect(setup).not.toHaveBeenCalled()
})

it('rolls back initialization and removes scheduled work', () => {
  const clock = createTestClock()

  const destroyed: string[] = []
  const createObserverPlugin = (name: string) =>
    definePlugin({
      name,
      events: [],
      setup({ schedule }) {
        schedule(20, () => destroyed.push('late'))

        return {
          onFrame() {},
          destroy() {
            destroyed.push(name)
          },
        }
      },
    })

  expect(() =>
    createManager({
      clock,
      plugins: [
        createObserverPlugin('a'),
        createObserverPlugin('b'),
        definePlugin({
          name: 'bad',
          events: [],
          setup() {
            throw new Error('setup')
          },
        }),
      ],
    }),
  ).toThrow('setup')
  expect(clock.getPendingCount()).toBe(0)
  clock.advance(20)
  expect(destroyed).toStrictEqual(['b', 'a'])
})

it('takes a listener snapshot, interrupts on reset and cleans up after errors', () => {
  const log: string[] = []
  const plugin = definePlugin({
    name: 'trace',
    events: ['tap'],
    setup({ emit }) {
      return {
        onFrame(frame) {
          emit('tap', frame)
        },
        reset() {
          log.push('reset')
        },
      }
    },
  })
  const manager = createManager({
    plugins: [plugin],
    onInput: () => log.push('input'),
  })
  const stop = manager.subscribe('tap', () => {
    log.push('first')
    remove()
  })
  const remove = manager.subscribe('tap', () => log.push('second'))

  manager.feed(start)
  stop()
  const reset = manager.subscribe('tap', () => manager.reset())

  manager.feed(start)
  reset()
  const fail = manager.subscribe('tap', () => {
    throw new Error('listener')
  })

  expect(() => manager.feed(start)).toThrow('listener')
  expect(manager.getState()).toBeUndefined()
  fail()
  manager.feed(start)
  expect(log).toStrictEqual([
    'first',
    'second',
    'input',
    'reset',
    'reset',
    'input',
  ])
})

it('rejects undeclared emissions and clears delayed work on idle cancellation', () => {
  const clock = createTestClock()

  const plugin = createMoveObserver()
  const gesture = createManager({
    clock,
    plugins: [plugin],
  })

  gesture.feed(start)
  expect(() =>
    gesture.feed({
      ...start,
      type: 'move',
    }),
  ).toThrow('cannot emit')
  gesture.feed(start)
  gesture.feed({
    ...start,
    type: 'end',
    points: [],
  })
  gesture.cancel()
  expect(clock.getPendingCount()).toBe(0)
})

function createMoveObserver() {
  return definePlugin({
    name: 'observer',
    events: [],
    setup({ emit, schedule }) {
      return {
        onFrame(frame) {
          schedule(20, () => {
            throw new Error('late')
          })

          if (frame.type === 'move') {
            // @ts-expect-error observer has no events
            emit('tap', frame)
          }
        },
      }
    },
  })
}

it('does not deliver an old subscription after a component replaces its callback', () => {
  const plugin = definePlugin({
    name: 'contact',
    events: ['tap'],
    setup({ emit }) {
      return {
        onFrame(frame) {
          emit('tap', frame)
        },
      }
    },
  })
  const manager = createManager({
    plugins: [plugin],
  })
  const log: string[] = []
  const stop = manager.subscribe('tap', () => log.push('old'))

  manager.feed(start)
  stop()
  manager.subscribe('tap', () => log.push('new'))
  stop()
  manager.feed({
    ...start,
    type: 'move',
  })
  expect(log).toStrictEqual(['old', 'new'])
  manager.destroy()
})

it('keeps manager fields out of plugin settings', () => {
  const observed: unknown[] = []
  const plugin = definePlugin({
    name: 'trace',
    events: [],
    setup({ options }) {
      observed.push(options)

      return {
        onFrame() {},
      }
    },
  })
  const gesture = createManager({
    plugins: [plugin],
    trace: () => {},
  })

  expect(observed).toStrictEqual([undefined])
  gesture.destroy()
})

it('cancels injected tasks once and ignores callbacks after destruction', () => {
  const cancel = vi.fn<() => void>()
  const run = vi.fn<() => void>()
  const pending: (() => void)[] = []
  const plugin = definePlugin({
    name: 'deferred',
    events: [],
    setup({ schedule }) {
      return {
        onFrame() {
          schedule(10, run)
        },
      }
    },
  })
  const manager = createManager({
    plugins: [plugin],
    clock: {
      getTime: () => 10,
      schedule(delay, task) {
        expect(delay).toBe(10)
        pending.push(task)

        return cancel
      },
    },
  })

  manager.feed(start)
  manager.destroy()
  manager.destroy()
  pending[0]?.()
  expect(cancel).toHaveBeenCalledOnce()
  expect(run).not.toHaveBeenCalled()
})

it('dispatches the same projected frame to plugins and observers', () => {
  const frames: unknown[] = []
  const plugin = definePlugin({
    name: 'mapPoint',
    events: [],
    setup() {
      return {
        onFrame: value => frames.push(value),
      }
    },
  })
  const manager = createManager({
    plugins: [plugin],
    mapPoint() {
      return {
        x: 7,
        y: 8,
      }
    },
    onInput: value => frames.push(value),
  })

  manager.feed(start)
  expect(frames[0]).toMatchObject({
    center: {
      x: 7,
      y: 8,
    },
  })
  expect(frames[1]).toBe(frames[0])
  manager.destroy()
})

it('keeps the original session usable after failed option setup', () => {
  const error = new Error('invalid threshold')
  const destroy = vi.fn<() => void>()
  const trace: string[] = []
  const setup = vi.fn<() => { onFrame: () => void; destroy: () => void }>(
    () => ({
      onFrame() {},
      destroy,
    }),
  )
  const plugin = definePlugin({
    name: 'pan',
    events: [],
    setup,
  })
  const manager = createManager({
    plugins: [plugin],
    trace: entry => trace.push(entry.kind),
  })
  const frame = manager.feed(start)

  setup.mockImplementationOnce(() => {
    throw error
  })

  expect(() =>
    manager.updateOptions({
      pan: {
        threshold: -1,
      },
    }),
  ).toThrow(error)
  expect(manager.getState()).toBe(frame)
  expect(destroy).not.toHaveBeenCalled()
  manager.updateOptions({
    pan: {
      threshold: 0,
    },
  })
  expect(destroy).toHaveBeenCalledOnce()
  expect(trace).toStrictEqual(['input', 'input', 'reset'])
  manager.destroy()
  expect(destroy).toHaveBeenCalledTimes(2)
  expect(trace.at(-1)).toBe('destroy')
})

it('disposes both installations when a cancellation callback destroys the manager', () => {
  const destroy = vi.fn<() => void>()
  const plugin = definePlugin({
    name: 'pan',
    events: [],
    setup() {
      return {
        onFrame() {},
        destroy,
      }
    },
  })
  const onInput = vi.fn<() => void>()
  const manager = createManager({
    plugins: [plugin],
    onInput,
  })

  manager.feed(start)
  onInput.mockImplementationOnce(manager.destroy)
  manager.updateOptions({
    pan: {
      threshold: 12,
    },
  })
  expect(manager.feed(start)).toBeUndefined()
  expect(destroy).toHaveBeenCalledTimes(2)
})

it('preserves the plugin error when reset also fails and accepts a fresh session', () => {
  const error = new RangeError('plugin')
  const onFrame = vi.fn<() => void>().mockImplementationOnce(() => {
    throw error
  })
  const reset = vi.fn<() => void>().mockImplementationOnce(() => {
    throw new Error('cleanup')
  })
  const manager = createManager({
    plugins: [
      definePlugin({
        name: 'probe',
        events: [],
        setup() {
          return {
            onFrame,
            reset,
          }
        },
      }),
    ],
  })
  let thrown: unknown

  try {
    manager.feed(start)
  } catch (caught) {
    thrown = caught
  }

  expect(thrown).toBe(error)
  expect(reset).toHaveBeenCalledOnce()
  expect(manager.getState()).toBeUndefined()
  expect(manager.feed(start)?.isFirst).toBe(true)
  manager.destroy()
})

function exerciseCleanupFailure(method: 'reset' | 'destroy') {
  const calls: string[] = []
  const failure = new Error('timer')
  const manager = createManager({
    plugins: [
      definePlugin({
        name: 'probe',
        events: [],
        setup({ schedule }) {
          schedule(1, () => {})
          schedule(2, () => {})

          return {
            onFrame() {
              calls.push('frame')
            },
            [method]() {
              calls.push('hook')

              throw new Error('hook')
            },
          }
        },
      }),
    ],
    clock: {
      getTime: () => 0,
      schedule(delay) {
        return () => {
          calls.push(String(delay))

          if (delay === 1) {
            throw failure
          }
        }
      },
    },
    trace(event) {
      if (event.kind === method) {
        calls.push('trace')

        throw new Error('trace')
      }
    },
  })

  expect(() => manager[method]()).toThrow(
    expect.toSatisfy(error => error === failure),
  )
  expect(calls).toStrictEqual(['1', '2', 'hook', 'trace'])

  return manager
}

it('recovers after reset encounters timer, hook and trace failures', () => {
  const manager = exerciseCleanupFailure('reset')

  expect(manager.feed(start)?.isFirst).toBe(true)
  manager.destroy()
})

it('remains disposed after destroy encounters timer, hook and trace failures', () => {
  const manager = exerciseCleanupFailure('destroy')

  manager.destroy()
  expect(manager.feed(start)).toBeUndefined()
})

it('preserves the hook error when cleanup tracing fails', () => {
  const failure = new Error('hook')
  const manager = createManager({
    plugins: [
      definePlugin({
        name: 'probe',
        events: [],
        setup() {
          return {
            onFrame() {},
            reset() {
              throw failure
            },
          }
        },
      }),
    ],
    trace() {
      throw new Error('trace')
    },
  })

  expect(() => manager.reset()).toThrow(
    expect.toSatisfy(error => error === failure),
  )
})

declare module '@one-touch/plugin' {
  interface GestureOptionsMap {
    revisionProbe: { revision: number }
  }
  interface GestureExtensionMap {
    revisionProbe: { revision: number }
  }
}

it('rolls back extensions on cancellation failure and disposes each installation once', () => {
  const error = new Error('cancel')
  const disposed: number[] = []
  const dispose = vi.fn<() => void>().mockImplementationOnce(() => {
    throw new Error('rollback')
  })
  const revisionProbe = definePlugin({
    name: 'revisionProbe',
    events: [],
    setup({ options }) {
      const { revision = 0 } = {
        ...options,
      }

      return {
        extension: {
          revision,
        },
        onFrame() {},
        destroy() {
          disposed.push(revision)

          dispose()
        },
      }
    },
  })
  const onInput = vi.fn<() => void>()
  const manager = createManager({
    plugins: [revisionProbe],
    onInput,
  })
  const original = manager.extensions.revisionProbe

  manager.feed(start)
  onInput.mockImplementationOnce(() => {
    throw error
  })
  expect(() =>
    manager.updateOptions({
      revisionProbe: {
        revision: 1,
      },
    }),
  ).toThrow(error)
  expect(manager.extensions.revisionProbe).toBe(original)
  expect(disposed).toStrictEqual([1])
  expect(manager.feed(start)?.isFirst).toBe(true)
  manager.updateOptions({
    revisionProbe: {
      revision: 2,
    },
  })
  expect(manager.extensions.revisionProbe.revision).toBe(2)
  expect(original.revision).toBe(0)
  expect(disposed).toStrictEqual([1, 0])
  manager.destroy()
  manager.destroy()
  expect(disposed).toStrictEqual([1, 0, 2])
})

it('replaces factory options on creation and shallowly merges subsequent patches', () => {
  const installed: unknown[] = []
  const plugin = definePlugin({
    name: 'pan',
    events: [],
    options: {
      axis: 'x',
      threshold: 12,
    },
    setup({ options }) {
      installed.push(options)

      return {
        onFrame() {},
      }
    },
  })
  const manager = createManager({
    plugins: [plugin],
    options: {
      pan: {
        threshold: 4,
      },
    },
  })

  const patch = {
    axis: 'y',
  } as const

  Object.setPrototypeOf(patch, null)
  manager.updateOptions({
    pan: patch,
  })
  const frame = manager.feed(start)

  manager.updateOptions({
    pan: {
      threshold: 4,
    },
  })
  expect(manager.getState()).toBe(frame)
  expect(installed).toStrictEqual([
    {
      threshold: 4,
    },
    {
      threshold: 4,
      axis: 'y',
    },
  ])
  manager.destroy()
})

it('prevents host timer overflow while allowing longer injected deadlines', () => {
  const run = vi.fn<() => void>()
  const plugin = definePlugin({
    name: 'timer',
    events: [],
    setup({ schedule }) {
      return {
        onFrame() {
          schedule(2147483648, run)
        },
      }
    },
  })
  const host = createManager({
    plugins: [plugin],
  })
  const clock = createTestClock()
  const logical = createManager({
    plugins: [plugin],
    clock,
  })

  try {
    expect(() => host.feed(start)).toThrow(RangeError)
    expect(host.getState()).toBeUndefined()
    logical.feed(start)
    clock.advance(2147483647)
    expect(run).not.toHaveBeenCalled()
    clock.advance(1)
    expect(run).toHaveBeenCalledOnce()
  } finally {
    host.destroy()
    logical.destroy()
  }
})

declare module '@one-touch/plugin' {
  interface GestureOptionsMap {
    nestedLimits: { axis?: string; range?: { min?: number; max?: number } }
  }
}

it('replaces nested option values as a unit and skips a patch with identical references', () => {
  const installed: unknown[] = []
  const plugin = definePlugin({
    name: 'nestedLimits',
    events: [],
    options: {
      axis: 'x',
      range: {
        min: 1,
        max: 10,
      },
    },
    setup({ options }) {
      installed.push(options)

      return {
        onFrame() {},
      }
    },
  })
  const manager = createManager({
    plugins: [plugin],
  })
  const range = {
    max: 5,
  }

  manager.updateOptions({
    nestedLimits: {
      range,
    },
  })
  const frame = manager.feed(start)

  manager.updateOptions({
    nestedLimits: {
      range,
    },
  })
  expect(manager.getState()).toBe(frame)
  expect(installed).toHaveLength(2)
  expect(installed[1]).toStrictEqual({
    axis: 'x',
    range: {
      max: 5,
    },
  })
  manager.destroy()
})

it.each([-1, Number.NaN, Infinity])(
  'rejects a plugin delay of %s and clears earlier work in the same frame',
  delay => {
    const clock = createTestClock()
    const run = vi.fn<() => void>()
    const plugin = definePlugin({
      name: 'timer',
      events: [],
      setup({ schedule }) {
        return {
          onStart() {
            schedule(5, run)
            schedule(delay, run)
          },
        }
      },
    })
    const manager = createManager({
      clock,
      plugins: [plugin],
    })

    expect(() => manager.feed(start)).toThrow('Invalid timer delay')
    expect(manager.getState()).toBeUndefined()
    expect(clock.getPendingCount()).toBe(0)
    clock.advance(10)
    expect(run).not.toHaveBeenCalled()
    manager.destroy()
  },
)

it('rejects nested input and admits a fresh session after the outer frame fails', () => {
  const clock = createTestClock()
  const run = vi.fn<() => void>()
  const onInput = vi.fn<() => void>()
  const manager = createManager({
    clock,
    plugins: [createDelayedPlugin(run)],
    onInput,
  })

  onInput.mockImplementationOnce(() => {
    manager.feed(start)
  })
  expect(() => manager.feed(start)).toThrow('Nested gesture dispatch')
  expect(manager.getState()).toBeUndefined()
  expect(clock.getPendingCount()).toBe(0)
  expect(manager.feed(start)?.isFirst).toBe(true)
  clock.advance(10)
  expect(run).toHaveBeenCalledOnce()
  manager.destroy()
})

it('skips remaining filters when the first predicate resets the session', () => {
  const first = vi.fn<() => boolean>(() => true)
  const second = vi.fn<() => boolean>(() => true)
  const manager = createManager({
    plugins: [
      definePlugin({
        name: 'first',
        events: [],
        enabled: first,
        setup() {
          return {
            onFrame() {},
          }
        },
      }),
      definePlugin({
        name: 'second',
        events: [],
        apply: second,
        setup() {
          return {
            onFrame() {},
          }
        },
      }),
    ],
  })

  first.mockImplementationOnce(() => {
    manager.reset()

    return true
  })
  manager.feed(start)
  expect(second).not.toHaveBeenCalled()
  expect(manager.getState()).toBeUndefined()
  manager.feed(start)
  expect(second).toHaveBeenCalledOnce()
  manager.destroy()
})

it('ignores cancellation and timer registration during cleanup and after destruction', () => {
  const clock = createTestClock()
  const run = vi.fn<() => void>()
  const reset = vi.fn<() => void>()
  const plugin = definePlugin({
    name: 'cleanup',
    events: [],
    setup({ schedule, onReset }) {
      onReset(reset)

      return {
        extension: {
          enqueue: () => schedule(1, run),
        },
      }
    },
  })
  const manager = createManager({
    clock,
    plugins: [plugin],
  })
  const { enqueue } = manager.extensions.cleanup

  reset.mockImplementation(() => {
    manager.cancel()
    enqueue()
  })
  manager.feed(start)
  manager.reset()
  expect(reset).toHaveBeenCalledOnce()
  expect(clock.getPendingCount()).toBe(0)
  manager.destroy()
  manager.cancel()
  const stop = enqueue()

  expect(clock.getPendingCount()).toBe(0)
  stop()
  clock.advance(1)
  expect(run).not.toHaveBeenCalled()
})

it('preserves plugin tasks on partial cancel and cleans up on terminal cancel', () => {
  const clock = createTestClock()
  const run = vi.fn<() => void>()
  const phases: string[] = []
  const probe = definePlugin({
    name: 'probe',
    events: [],
    setup({ schedule, onReset }) {
      onReset(() => phases.push('reset'))

      return {
        onStart() {
          schedule(10, run)
        },
        onCancel: () => phases.push('terminal'),
        onFrame: frame => phases.push(frame.type),
      }
    },
  })
  const manager = createManager({
    plugins: [probe],
    clock,
    pointerCancel: 'contact',
  })
  const second = {
    ...point,
    id: 2,
  }

  manager.feed(
    createInput('start', {
      points: [point, second],
    }),
  )
  manager.feed(
    createInput('cancel', {
      points: [point],
      changedPoints: [second],
    }),
  )
  clock.advance(10)
  expect(run).toHaveBeenCalledOnce()
  expect(phases).toStrictEqual(['start', 'cancel'])
  manager.feed(
    createInput('cancel', {
      points: [],
      changedPoints: [point],
    }),
  )
  expect(phases).toStrictEqual([
    'start',
    'cancel',
    'terminal',
    'cancel',
    'reset',
  ])
  manager.destroy()
})
