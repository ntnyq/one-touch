import { createSession } from '@one-touch/core'
import { definePlugin } from '@one-touch/plugin'
import { createPluginTester, createGestureDriver } from '@one-touch/test-utils'
import { expect, expectTypeOf, it, vi } from 'vitest'
import { PluginDispatch } from '../src/dispatch.ts'
import { createExclusiveRule, createManager } from '../src/index.ts'

it('checks eligibility once on moves without a phase hook', () => {
  const isDisabled = vi.fn<() => boolean>(() => false)
  const dispatch = new PluginDispatch(undefined, isDisabled, () => false)
  const onFrame = vi.fn<() => void>()

  dispatch.hooks = {
    onFrame,
  }
  const driver = createGestureDriver(() =>
    createSession({
      onInput: frame => dispatch.onFrame(frame),
    }),
  )

  driver.press()
  isDisabled.mockClear()
  driver.move({
    x: 12,
  })
  expect(onFrame).toHaveBeenCalledTimes(2)
  expect(isDisabled).toHaveBeenCalledOnce()
  driver.destroy()
})

it('dispatches session phases before frame hooks and distinguishes partial changes', () => {
  const calls: string[] = []
  const tester = createPluginTester(
    definePlugin({
      name: 'observer',
      events: [],
      setup() {
        return {
          onStart: () => calls.push('start'),
          onMove: () => calls.push('move'),
          onEnd: () => calls.push('end'),
          onCancel: () => calls.push('cancel'),
          onFrame: frame => calls.push(`frame-${frame.type}`),
          reset: () => calls.push('reset'),
        }
      },
    }),
  )

  tester.press({
    id: 1,
  })
  tester.press({
    id: 2,
  })
  tester.release(1)
  tester.move({
    id: 2,
    x: 8,
  })
  tester.release(2)
  tester.press()
  tester.cancel()
  expect(calls).toStrictEqual([
    'start',
    'frame-start',
    'frame-start',
    'frame-end',
    'move',
    'frame-move',
    'end',
    'frame-end',
    'start',
    'frame-start',
    'cancel',
    'frame-cancel',
    'reset',
  ])
  tester.destroy()
})

it('checks enabled before apply once per session with the resolved settings', () => {
  let active = false
  const calls: string[] = []
  const tester = createPluginTester(
    definePlugin({
      name: 'longPress',
      events: ['longPress'],
      defaults: {
        delay: 20,
      },
      resolveOptions: options => options.delay / 2,
      enabled(frame, limit) {
        expectTypeOf(limit).toEqualTypeOf<number>()
        calls.push('enabled')

        expect(frame.isFirst).toBe(true)

        return active
      },
      apply(frame, limit) {
        calls.push('apply')

        return frame.center.x <= limit
      },
      setup({ emit }) {
        return {
          onMove: frame => emit('longPress', frame),
        }
      },
    }),
  )

  tester.press()
  active = true
  tester.move({
    x: 1,
  })
  tester.release()
  tester.press({
    x: 11,
  })
  tester.move({
    x: 0,
  })
  tester.release()
  tester.press({
    x: 10,
  })
  active = false
  tester.move({
    x: 30,
  })
  tester.release()
  expect(calls).toStrictEqual([
    'enabled',
    'enabled',
    'apply',
    'enabled',
    'apply',
  ])
  expect(tester.events.map(event => event.payload.center.x)).toStrictEqual([30])
  tester.destroy()
})

it('preserves overrides across option replacement and isolates installations', () => {
  const start = vi.fn<() => void>()
  const plugin = definePlugin({
    name: 'longPress',
    events: [],
    enabled: false,
    setup() {
      return {
        onStart: start,
      }
    },
  })
  const first = createPluginTester(plugin)
  const second = createPluginTester(plugin)

  first.tap()
  first.gesture.enable('longPress')
  first.gesture.updateOptions({
    longPress: {
      delay: 100,
    },
  })
  first.tap()
  second.tap()
  expect(start).toHaveBeenCalledOnce()
  first.destroy()
  second.destroy()
})

it('withdraws excluded candidates before lower priority recognizers emit', () => {
  const first = definePlugin({
    name: 'first',
    events: ['longPress'],
    apply: () => false,
    setup() {
      return {
        onStart() {
          throw new Error('excluded')
        },
      }
    },
  })
  const second = definePlugin({
    name: 'second',
    events: ['tap'],
    setup({ emit }) {
      return {
        onStart: frame => emit('tap', frame),
      }
    },
  })
  const onTap = vi.fn<() => void>()
  const driver = createGestureDriver(clock =>
    createManager({
      clock,
      plugins: [second, first],
      rules: [createExclusiveRule('first', 'second')],
      onTap,
    }),
  )

  driver.press()
  expect(onTap).toHaveBeenCalledOnce()
  driver.destroy()
})

it('clears delayed work on exclusion and resumes on the next accepted start', () => {
  const run = vi.fn<() => void>()
  const tester = createPluginTester(
    definePlugin({
      name: 'timer',
      events: [],
      apply: frame => frame.center.x === 0,
      setup({ schedule }) {
        return {
          onEnd() {
            schedule(500, run)
          },
        }
      },
    }),
  )

  tester.tap({
    x: 0,
  })
  expect(tester.clock.getPendingCount()).toBe(1)
  tester.tap({
    x: 1,
  })
  expect(tester.clock.getPendingCount()).toBe(0)
  tester.tap({
    x: 0,
  })
  tester.advance(500)
  expect(run).toHaveBeenCalledOnce()
  tester.destroy()
})

it('stops generic delivery when the phase resets the session', () => {
  const frame = vi.fn<() => void>()
  const tester = createPluginTester(
    definePlugin({
      name: 'interrupt',
      events: [],
      setup() {
        return {
          onStart() {
            tester.gesture.reset()
          },
          onFrame: frame,
        }
      },
    }),
  )

  tester.press()
  expect(frame).not.toHaveBeenCalled()
  tester.destroy()
})

it('resets on a predicate error and evaluates the next session normally', () => {
  const reset = vi.fn<() => void>()
  const start = vi.fn<() => void>()
  const apply = vi
    .fn<() => boolean>()
    .mockImplementationOnce(() => {
      throw new Error('selection failed')
    })
    .mockReturnValue(true)
  const tester = createPluginTester(
    definePlugin({
      name: 'selection',
      events: [],
      apply,
      setup() {
        return {
          onStart: start,
          reset,
        }
      },
    }),
  )

  expect(() => tester.press()).toThrow('selection failed')
  expect(reset).toHaveBeenCalledOnce()
  expect(start).not.toHaveBeenCalled()
  tester.press({
    id: 9,
  })
  expect(start).toHaveBeenCalledOnce()
  tester.destroy()
})

it('rejects empty input handlers and rolls back setup', () => {
  const dispose = vi.fn<() => void>()
  const plugin = definePlugin({
    name: 'empty',
    events: [],
    setup({ onDispose }) {
      onDispose(dispose)

      return {}
    },
  })

  expect(() => createPluginTester(plugin)).toThrow('Missing input hook')
  expect(dispose).toHaveBeenCalledOnce()
})

it('stops delivery when a move disables the next plugin and resumes after enable', () => {
  const move = vi.fn<() => void>()
  const disable = vi.fn<() => void>()
  const driver = createGestureDriver(() =>
    createManager({
      plugins: [
        definePlugin({
          name: 'control',
          events: [],
          setup() {
            return {
              onMove: disable,
            }
          },
        }),
        definePlugin({
          name: 'observer',
          events: [],
          setup() {
            return {
              onMove: move,
            }
          },
        }),
      ],
    }),
  )

  disable.mockImplementationOnce(() => driver.gesture.disable('observer'))
  driver.press()
  driver.move({
    x: 10,
  })
  driver.release(1)
  driver.press()
  driver.move({
    x: 20,
  })
  driver.release(1)
  expect(move).not.toHaveBeenCalled()
  driver.gesture.enable('observer')
  driver.press()
  driver.move({
    x: 30,
  })
  expect(move).toHaveBeenCalledOnce()
  driver.destroy()
})
