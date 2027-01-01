import { createManager } from '@one-touch/manager'
import { createPluginTester } from '@one-touch/test-utils'
import { bonus, counter, pulse } from 'one-touch-press-counter'

function acceptString(value: string) {
  return value
}

const manager = createManager({
  plugins: [pulse, bonus, counter],
  options: {
    pulse: {
      delayMs: 25,
    },
  },
})

manager.subscribe('counted', payload => {
  payload.count.toFixed()
  payload.delayMs.toFixed()
  // @ts-expect-error Local payload fields stay typed.
  acceptString(payload.count)
})
manager.once('pulseReady', delay => delay.toFixed())
manager.extensions.counter.read().toFixed()
// @ts-expect-error The counter exposes a number.
acceptString(manager.extensions.counter.read())
// @ts-expect-error Only registered events are available.
manager.subscribe('unknown', () => {})
manager.destroy()

const tester = createPluginTester([pulse, counter], {
  pulse: {
    delayMs: 25,
  },
})

tester.assertEvent('counted').count.toFixed()
tester.assertExtension('pulse', state => state.pending())
// @ts-expect-error The optional provider is absent.
Object.is(tester.gesture.extensions.bonus, undefined)
// @ts-expect-error A consumer cannot precede its required provider.
createPluginTester([counter, pulse])
createManager({
  // @ts-expect-error A consumer cannot precede an installed optional provider.
  plugins: [pulse, counter, bonus],
})
