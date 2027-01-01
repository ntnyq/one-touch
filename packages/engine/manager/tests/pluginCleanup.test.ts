import { definePlugin } from '@one-touch/plugin'
import { createGestureDriver, createTestClock } from '@one-touch/test-utils'
import { expect, it, vi } from 'vitest'
import { createManager, createRaceRule } from '../src/index.ts'

it('runs returned hooks first and scopes registrations to one installation', () => {
  const calls: string[] = []
  const plugin = definePlugin({
    name: 'cleanup',
    events: [],
    setup({ onReset, onDispose }) {
      onReset(() => calls.push('first'))
      onReset(() => calls.push('second'))
      onDispose(() => calls.push('outer'))
      onDispose(() => calls.push('inner'))

      return {
        onFrame() {},
        reset: () => calls.push('reset'),
        destroy: () => calls.push('destroy'),
      }
    },
  })
  const a = createManager({
    plugins: [plugin],
  })
  const b = createManager({
    plugins: [plugin],
  })

  a.reset()
  a.cancel()
  a.destroy()
  a.destroy()
  b.destroy()
  expect(calls).toStrictEqual([
    'reset',
    'first',
    'second',
    'reset',
    'first',
    'second',
    'destroy',
    'inner',
    'outer',
    'destroy',
    'inner',
    'outer',
  ])
})

it('unwinds incomplete setup before prior plugins and preserves the setup error', () => {
  const calls: string[] = []
  const clock = createTestClock()
  const previous = definePlugin({
    name: 'previous',
    events: [],
    setup({ onDispose }) {
      onDispose(() => calls.push('previous'))

      return {
        onFrame() {},
      }
    },
  })
  const broken = definePlugin({
    name: 'broken',
    events: [],
    setup({ onDispose, onReset, schedule }) {
      schedule(10, () => calls.push('timer'))
      onReset(() => calls.push('reset'))
      onDispose(() => calls.push('partial'))
      onDispose(() => {
        throw new Error('cleanup')
      })

      throw new Error('setup failed')
    },
  })

  expect(() =>
    createManager({
      plugins: [previous, broken],
      clock,
    }),
  ).toThrow('setup failed')
  expect(clock.getPendingCount()).toBe(0)
  expect(calls).toStrictEqual(['partial', 'previous'])
})

it('continues after cleanup failures and rejects registration outside setup', () => {
  const reset = vi.fn<() => void>()
  const dispose = vi.fn<() => void>()
  const plugin = definePlugin({
    name: 'failure',
    events: [],
    setup({ onReset, onDispose }) {
      onReset(() => {
        throw new Error('reset failed')
      })
      onReset(reset)
      onDispose(dispose)
      onDispose(() => {
        throw new Error('dispose failed')
      })

      return {
        onFrame() {
          onDispose(dispose)
        },
        destroy() {
          throw new Error('destroy failed')
        },
      }
    },
  })
  const driver = createGestureDriver(clock =>
    createManager({
      plugins: [plugin],
      clock,
    }),
  )

  expect(() => driver.press()).toThrow('during plugin setup')
  expect(() => driver.reset()).toThrow('reset failed')
  expect(reset).toHaveBeenCalledTimes(2)
  expect(() => driver.destroy()).toThrow('destroy failed')
  expect(dispose).toHaveBeenCalledOnce()
})

it('disposes failed replacements without resetting the live installation', () => {
  const calls: string[] = []
  const plugin = createReplacementPlugin(calls)
  const manager = createManager({
    plugins: [plugin],
  })

  expect(() =>
    manager.updateOptions({
      longPress: {
        delay: -1,
      },
    }),
  ).toThrow('invalid delay')
  manager.updateOptions({
    longPress: {
      delay: 20,
    },
  })
  manager.destroy()
  expect(calls).toStrictEqual([
    'dispose -1',
    'reset 10',
    'dispose 10',
    'dispose 20',
  ])
})

it('preserves silent releases but resets on explicit rejection and cancellation', () => {
  const reset = vi.fn<() => void>()
  const candidate = createCandidate(reset)
  const other = definePlugin({
    name: 'other',
    events: ['swipe'],
    setup() {
      return {
        onFrame() {},
      }
    },
  })
  const driver = createGestureDriver(clock =>
    createManager({
      clock,
      plugins: [candidate, other],
      rules: [createRaceRule('candidate', 'other')],
    }),
  )

  driver.tap({
    x: 0,
  })
  expect(reset).not.toHaveBeenCalled()
  driver.press({
    x: 20,
  })
  expect(reset).toHaveBeenCalledOnce()
  driver.cancel()
  expect(reset).toHaveBeenCalledTimes(2)
  driver.destroy()
})

function createReplacementPlugin(calls: string[]) {
  return definePlugin({
    name: 'longPress',
    events: [],
    defaults: {
      delay: 10,
    },
    setup({ options: { delay }, onDispose, onReset }) {
      onDispose(() => calls.push(`dispose ${delay}`))
      onReset(() => calls.push(`reset ${delay}`))

      if (delay < 0) {
        throw new Error('invalid delay')
      }

      return {
        onFrame() {},
      }
    },
  })
}

function createCandidate(reset: () => void) {
  return definePlugin({
    name: 'candidate',
    events: ['tap'],
    setup({ onReset, fail }) {
      onReset(reset)

      return {
        shouldPreserveOnRelease: true,
        onFrame(frame) {
          if (frame.center.x > 10) {
            fail()
          }
        },
      }
    },
  })
}
