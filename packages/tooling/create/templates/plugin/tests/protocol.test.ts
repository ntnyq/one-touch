import { definePlugin, PLUGIN_PROTOCOL } from '@one-touch/plugin'
import { createPluginTester } from '@one-touch/test-utils'
import {
  bonus as optional,
  counter as consumer,
  pulse as provider,
  SUPPORTED_PROTOCOLS as protocols,
} from 'one-touch-press-counter'
import manifest from 'one-touch-press-counter/package.json' with { type: 'json' }
import { expect, test } from 'vitest'

test('checks every registration against the tested protocol', () => {
  expect(protocols).toStrictEqual([PLUGIN_PROTOCOL])
  const registrations = [provider, optional, consumer] as const
  const tester = createPluginTester(registrations)

  for (const entry of tester.gesture.getPlugins()) {
    expect(protocols).toContain(entry.protocol)
    expect(entry.meta?.version).toBe(manifest.version)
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

  // @ts-expect-error Check a protocol rejected by both TypeScript and the manager.
  expect(() => createPluginTester([guard, provider, incompatible])).toThrow(
    `${consumer.name}: protocol ${incompatible.protocol}, expected ${PLUGIN_PROTOCOL}`,
  )
  expect(
    // @ts-expect-error Exercise invalid registration order at runtime.
    () => createPluginTester([guard, consumer]),
  ).toThrow(/Missing dependency/)
  expect(
    // @ts-expect-error Exercise invalid registration order at runtime.
    () => createPluginTester([guard, consumer, provider]),
  ).toThrow(/out of order/)
  expect(
    // @ts-expect-error Exercise invalid registration order at runtime.
    () => createPluginTester([guard, provider, consumer, optional]),
  ).toThrow(/out of order/)
  expect(setups).toBe(0)
})

test('reset and destruction cancel the provider timer', () => {
  for (const tester of [
    createPluginTester(provider),
    createPluginTester([provider, consumer]),
    createPluginTester([provider, optional, consumer]),
  ]) {
    tester.press()
    expect(tester.clock.getPendingCount()).toBe(1)
    tester.reset()
    expect(tester.clock.getPendingCount()).toBe(0)
    tester.press()
    // Check the manager before driver teardown clears its own clock.
    tester.gesture.destroy()
    expect(tester.clock.getPendingCount()).toBe(0)
    tester.destroy()
  }
})
