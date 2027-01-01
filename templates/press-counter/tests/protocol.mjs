import assert from 'node:assert/strict'
import test from 'node:test'
import { definePlugin, PLUGIN_PROTOCOL } from '@one-touch/plugin'
import { createPluginTester } from '@one-touch/test-utils'

/**
 * Reuse with a standalone provider and a consumer that requires it.
 */
export function testProtocol({
  protocols,
  version,
  provider,
  consumer,
  optional,
}) {
  test('checks every registration against the tested protocol', () => {
    assert.deepEqual(protocols, [PLUGIN_PROTOCOL])
    const registrations = [provider, optional, consumer]
    const tester = createPluginTester(registrations)

    for (const entry of tester.gesture.getPlugins()) {
      assert.ok(protocols.includes(entry.protocol))
      assert.equal(entry.meta?.version, version)
    }

    tester.destroy()
  })

  test('rejects unknown protocols and invalid dependencies before setup', () => {
    let setups = 0
    const guard = definePlugin({
      name: 'guard',
      events: [],
      setup() {
        setups++

        return {
          onFrame() {},
        }
      },
    })
    const incompatible = {
      ...consumer,
      protocol: PLUGIN_PROTOCOL + 1,
    }

    assert.throws(() => createPluginTester([guard, provider, incompatible]), {
      message: `${consumer.name}: protocol ${incompatible.protocol}, expected ${PLUGIN_PROTOCOL}`,
    })
    assert.throws(
      () => createPluginTester([guard, consumer]),
      /Missing dependency/,
    )
    assert.throws(
      () => createPluginTester([guard, consumer, provider]),
      /out of order/,
    )
    assert.throws(
      () => createPluginTester([guard, provider, consumer, optional]),
      /out of order/,
    )
    assert.equal(setups, 0)
  })

  test('reset and destruction cancel the provider timer', () => {
    checkTimerCleanup(provider)
    checkTimerCleanup([provider, consumer])
    checkTimerCleanup([provider, optional, consumer])
  })
}

function checkTimerCleanup(plugins) {
  const tester = createPluginTester(plugins)

  tester.press()
  assert.equal(tester.clock.getPendingCount(), 1)
  tester.reset()
  assert.equal(tester.clock.getPendingCount(), 0)
  tester.press()
  // Check the manager before driver teardown clears its own clock.
  tester.gesture.destroy()
  assert.equal(tester.clock.getPendingCount(), 0)
  tester.destroy()
}
