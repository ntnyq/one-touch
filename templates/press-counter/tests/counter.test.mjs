import assert from 'node:assert/strict'
import test from 'node:test'
import { definePlugin } from '@one-touch/plugin'
import { createPluginTester } from '@one-touch/test-utils'
import {
  bonus,
  counter,
  pulse,
  SUPPORTED_PROTOCOLS,
} from 'one-touch-press-counter'
import manifest from 'one-touch-press-counter/package.json' with { type: 'json' }
import { testProtocol } from './protocol.mjs'

testProtocol({
  protocols: SUPPORTED_PROTOCOLS,
  version: manifest.version,
  provider: pulse,
  consumer: counter,
  optional: bonus,
})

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
  assert.equal(tester.clock.getPendingCount(), 0)
  tester.press()
  tester.advance(5)
  tester.assertEvents(['pulseReady'])
  assert.equal(tester.assertEvent('pulseReady'), 5)
  tester.assertExtension('pulse', state => !state.pending())
  tester.destroy()
})

test('counts one event per delivery and resets the instance extension', () => {
  const tester = createPluginTester([pulse, bonus, counter])

  tester.press()
  tester.advance(100)
  tester.assertEvents(['pulseReady', 'counted'])
  assert.deepEqual(tester.assertEvent('counted'), {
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
  const released = []
  let installation = 0
  const probe = definePlugin({
    name: 'probe',
    events: [],
    setup({ schedule, onDispose }) {
      const id = ++installation

      onDispose(() => released.push(id))

      if (id === 2) {
        schedule(1, () => assert.fail('rolled-back timer ran'))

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
  assert.throws(
    () => tester.gesture.updateOptions(patch),
    error => error === failure,
  )
  assert.deepEqual(released, [2])
  assert.equal(tester.clock.getPendingCount(), 1)
  tester.advance(100)
  assert.equal(previous.read(), 1)
  tester.release()
  tester.gesture.updateOptions(patch)
  const retained = previous.read()

  assert.notEqual(tester.gesture.extensions.counter, previous)
  tester.press()
  tester.advance(10)
  tester.assertEventCount('counted', 2)
  tester.assertExtension('counter', state => state.read() === 1)
  assert.equal(previous.read(), retained)
  tester.destroy()
  assert.deepEqual(released, [2, 1, 3])
})

test('rejects invalid delays and clears the pending extension on every exit', () => {
  for (const delayMs of [-1, Number.NaN, Infinity]) {
    assert.throws(
      () =>
        createPluginTester(pulse, {
          pulse: {
            delayMs,
          },
        }),
      RangeError,
    )
  }

  const tester = createPluginTester(pulse)
  const state = tester.gesture.extensions.pulse

  tester.press()
  assert.equal(state.pending(), true)
  tester.reset()
  assert.equal(state.pending(), false)
  tester.press()
  tester.gesture.destroy()
  assert.equal(state.pending(), false)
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
    assert.equal(tester.gesture.extensions.pulse.pending(), lifted === 2)
    tester.advance(40)
    assert.equal(tester.gesture.extensions.counter.read(), lifted === 2 ? 1 : 0)
    tester.release(lifted === 2 ? 1 : 2)
  }
  tester.destroy()
})
