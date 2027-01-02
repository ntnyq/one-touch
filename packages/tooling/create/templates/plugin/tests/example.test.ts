import { createPluginTester } from '@one-touch/test-utils'
import { bonus, counter, pulse } from 'one-touch-press-counter'
import { expect, test } from 'vitest'

test('rounds the delay up and applies bonus points', () => {
  const tester = createPluginTester([pulse, bonus, counter], {
    pulse: {
      delayMs: 24.5,
    },
  })

  tester.press()
  tester.advance(25)
  tester.assertEvents(['pulseReady', 'counted'])
  const { count, delayMs } = tester.assertEvent('counted')

  expect(tester.gesture.extensions.counter.read()).toBe(count)
  expect(count).toBe(2)
  expect(delayMs).toBe(25)
  tester.destroy()
})
