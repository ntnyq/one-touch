import assert from 'node:assert/strict'
import { createPluginTester } from '@one-touch/test-utils'
import { bonus, counter, pulse } from 'one-touch-press-counter'

const tester = createPluginTester([pulse, bonus, counter], {
  pulse: {
    delayMs: 24.5,
  },
})

tester.press()
tester.advance(25)
tester.assertEvents(['pulseReady', 'counted'])
const { count, delayMs } = tester.assertEvent('counted')

assert.equal(tester.gesture.extensions.counter.read(), count)
assert.equal(count, 2)
assert.equal(delayMs, 25)
console.log(count, delayMs)
tester.destroy()
