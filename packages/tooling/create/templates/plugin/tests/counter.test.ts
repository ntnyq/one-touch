import { definePlugin } from '@one-touch/plugin'
import { createPluginTester } from '@one-touch/test-utils'
import { bonus, counter, pulse } from 'one-touch-press-counter'
import { expect, test } from 'vitest'

test('resolves fractional delays and cancels short presses', () => {
  const tester = createPluginTester(pulse, {
    pulse: {
      delayMs: 4.5,
    },
  })

  tester.press()
  tester.advance(4)
  tester.assertEvents([])
  tester.assertExtension('pulse', state => state.pending())
  tester.release()
  expect(tester.clock.getPendingCount()).toBe(0)
  tester.press()
  tester.advance(5)
  tester.assertEvents(['pulseReady'])
  expect(tester.assertEvent('pulseReady')).toBe(5)
  tester.assertExtension('pulse', state => !state.pending())
  tester.destroy()
})

test('counts one event per delivery and resets the instance extension', () => {
  const tester = createPluginTester([pulse, bonus, counter])

  tester.press()
  tester.advance(100)
  tester.assertEvents(['pulseReady', 'counted'])
  expect(tester.assertEvent('counted')).toStrictEqual({
    count: 2,
    delayMs: 100,
  })
  tester.assertExtension('counter', state => state.read() === 2)
  tester.reset()
  tester.assertExtension('counter', state => state.read() === 0)
  tester.destroy()
})

test('rolls back failed setup and only delivers to the new subscription after replacement', () => {
  const failure = new Error('failed setup')
  const released: number[] = []
  let installation = 0
  const probe = definePlugin({
    name: 'probe',
    events: [],
    setup({ schedule, onDispose }) {
      const id = ++installation

      onDispose(() => released.push(id))

      if (id === 2) {
        schedule(1, () => expect.fail('rolled-back timer ran'))

        throw failure
      }

      return {
        onFrame() {},
      }
    },
  })
  const tester = createPluginTester([pulse, counter, probe])
  const previous = tester.gesture.extensions.counter
  const patch = {
    pulse: {
      delayMs: 10,
    },
  }

  tester.press()
  expect(() => tester.gesture.updateOptions(patch)).toThrow(
    expect.toSatisfy((error: unknown) => error === failure),
  )
  expect(released).toStrictEqual([2])
  expect(tester.clock.getPendingCount()).toBe(1)
  tester.advance(100)
  expect(previous.read()).toBe(1)
  tester.release()
  tester.gesture.updateOptions(patch)
  const retained = previous.read()

  expect(tester.gesture.extensions.counter).not.toBe(previous)
  tester.press()
  tester.advance(10)
  tester.assertEventCount('counted', 2)
  tester.assertExtension('counter', state => state.read() === 1)
  expect(previous.read()).toBe(retained)
  tester.destroy()
  expect(released).toStrictEqual([2, 1, 3])
})

test('rejects invalid delays and clears the pending extension on every exit', () => {
  for (const delayMs of [-1, Number.NaN, Infinity]) {
    expect(() =>
      createPluginTester(pulse, {
        pulse: {
          delayMs,
        },
      }),
    ).toThrow(RangeError)
  }

  const tester = createPluginTester(pulse)
  const state = tester.gesture.extensions.pulse

  tester.press()
  expect(state.pending()).toBe(true)
  tester.reset()
  expect(state.pending()).toBe(false)
  tester.press()
  tester.gesture.destroy()
  expect(state.pending()).toBe(false)
  tester.destroy()
})

test('only counts a press if its first contact survives the delay', () => {
  const tester = createPluginTester([pulse, counter])

  for (const lifted of [1, 2]) {
    tester.press({ id: 1 })
    tester.advance(50)
    tester.press({ id: 2 })
    tester.advance(10)
    tester.release(lifted)
    expect(tester.gesture.extensions.pulse.pending()).toBe(lifted === 2)
    tester.advance(40)
    expect(tester.gesture.extensions.counter.read()).toBe(lifted === 2 ? 1 : 0)
    tester.release(lifted === 2 ? 1 : 2)
  }
  tester.destroy()
})
