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
      plugins: [first, first],
    }),
  ).toThrow('first')
  expect(() =>
    createManager({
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
      plugins: [
        {
          ...first,
          // @ts-expect-error Simulate a JavaScript plugin claiming the session callback.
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
  const observer = (name: string) =>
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
        observer('a'),
        observer('b'),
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

  const plugin = observeMoves()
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

function observeMoves() {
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

it('detects configuration conflicts before setup regardless of registration order', () => {
  const setup = vi.fn<() => { onFrame: () => void }>(() => ({
    onFrame() {},
  }))
  const observer = definePlugin({
    name: 'onTap',
    events: [],
    setup,
  })
  const emitter = definePlugin({
    name: 'customTap',
    events: ['tap'],
    setup,
  })

  expect(() =>
    createManager({
      plugins: [observer, emitter],
    }),
  ).toThrow('onTap')
  expect(() =>
    createManager({
      plugins: [emitter, observer],
    }),
  ).toThrow('onTap')
  expect(setup).not.toHaveBeenCalled()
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
