import { createRaceRule } from '@one-touch/manager'
import { createLongPress, createTap } from '@one-touch/recognizers'
import { definePlugin } from 'one-touch/plugin'
import { expect, it, vi } from 'vitest'
import { createPluginTester } from '../src/index.ts'

it('ignores callback and mapper fields without creating demand for a hold', () => {
  const spy = vi.fn<() => void>()
  const options = {
    longPress: {
      delay: 300,
    },
    onLongPress: spy,
    onInput: spy,
    mapPoint: spy,
    lifecycleNow: spy,
    trace: spy,
  }
  const config = {
    plugins: [createLongPress()] as const,
    setup: spy,
    options,
    recordEvents: [],
  }
  const tester = createPluginTester(config)

  tester.press()
  expect(tester.clock.getPendingCount()).toBe(0)
  tester.advance(300)
  tester.release()
  tester.assertEvents([])
  expect(spy).not.toHaveBeenCalled()
  tester.destroy()
  expect(tester.traces.at(-1)?.kind).toBe('destroy')
})

it('reads only registered settings from variables in all three forms', () => {
  const spy = vi.fn<() => void>()
  const hold = createLongPress()
  const plugins = [hold] as const
  const options = {
    longPress: {
      delay: 300,
    },
    clock: {},
    trace: spy,
    onInput: spy,
    onLongPress: spy,
    mapPoint: spy,
    get rules(): never {
      throw new Error('rules is absent')
    },
    get doubleTap(): never {
      throw new Error('tap is absent')
    },
    get pan(): never {
      throw new Error('pan is absent')
    },
  }

  for (const tester of [
    createPluginTester(hold, options),
    createPluginTester(plugins, options),
    createPluginTester({
      plugins,
      options,
    }),
  ]) {
    tester.press({
      x: 12,
    })
    expect(tester.clock.getPendingCount()).toBe(1)
    tester.advance(299)
    tester.assertEvents([])
    tester.advance(1)
    tester.assertEvents(['longPress'])
    expect(tester.assertEvent('longPress').center.x).toBe(12)
    expect(tester.traces.some(entry => entry.kind === 'event')).toBe(true)
    tester.destroy()
    expect(spy).not.toHaveBeenCalled()
  }
})

it('ignores inherited overrides and rules nested inside named options', () => {
  const options = {
    tap: {
      tolerance: 5,
    },
    rules: ['invalid'],
  }

  Object.setPrototypeOf(options, {
    longPress: {
      delay: 1,
    },
    doubleTap: {
      interval: 1,
    },
  })
  const tester = createPluginTester({
    plugins: [
      createLongPress({
        delay: 300,
      }),
      createTap(),
    ],
    options,
  })

  tester.press()
  tester.advance(1)
  tester.assertEvents([])
  expect(tester.gesture.extensions.longPress.isPending()).toBe(true)
  tester.cancel()
  tester.tap()
  tester.advance(1)
  tester.assertEvents(['tap'])
  tester.destroy()
  expect(tester.clock.getPendingCount()).toBe(0)
})

it('keeps manager controls isolated even when a plugin shares their name', () => {
  const spy = vi.fn<() => void>()
  const mapper = definePlugin({
    name: 'mapPoint',
    events: [],
    setup() {
      return {
        onFrame() {},
      }
    },
  })
  const options = {
    mapPoint: spy,
    longPress: {
      delay: 300,
    },
  }
  const tester = createPluginTester([mapper, createLongPress()], options)

  tester.press()
  tester.advance(300)
  tester.assertEvents(['longPress'])
  expect(spy).not.toHaveBeenCalled()
  tester.destroy()
})

it('recognizes arrays before descriptor and configuration fields', () => {
  const plugins = Object.assign([createTap()] as const, {
    ...createLongPress(),
    plugins: [],
  })
  const tester = createPluginTester(plugins)

  tester.tap()
  tester.assertEvents(['tap'])
  expect(tester.gesture.extensions.tap.hasPendingTap()).toBe(true)
  tester.destroy()
})

it('rejects ambiguous and malformed inputs before any setup', () => {
  const setup = vi.fn<() => { onFrame: () => void }>(() => ({
    onFrame() {},
  }))
  const plugin = definePlugin({
    name: 'probe',
    events: [],
    setup,
  })
  const plugins = [plugin] as const
  const ambiguous = {
    ...plugin,
    plugins,
  }

  expect(() => createPluginTester(ambiguous)).toThrow('Ambiguous')

  for (const input of [
    null,
    {},
    {
      setup,
    },
    {
      plugins: plugin,
    },
    {
      plugins: [plugin, null],
    },
    {
      plugins,
      options: [],
    },
    {
      plugins,
      rules: 'invalid',
    },
  ]) {
    // @ts-expect-error Invalid JavaScript inputs must fail before installation.
    expect(() => createPluginTester(input)).toThrow(TypeError)
  }

  const config = {
    plugins,
  }

  // @ts-expect-error The named form takes a single argument.
  expect(() => createPluginTester(config, {})).toThrow(TypeError)
  // @ts-expect-error The recording list belongs in the named form.
  expect(() => createPluginTester(plugin, undefined, [])).toThrow(TypeError)
  expect(setup).not.toHaveBeenCalled()
})

it('keeps protocol mismatch diagnostics for single descriptors', () => {
  const incompatible = {
    ...createTap(),
    protocol: 2,
  }

  // @ts-expect-error Simulate a descriptor compiled for a different protocol.
  expect(() => createPluginTester(incompatible)).toThrow(
    'tap: protocol 2, expected 1',
  )
})

it('keeps settings for a rules plugin independent of composition and recording', () => {
  const plugin = definePlugin({
    name: 'rules',
    defaults: {
      limit: 1,
    },
    events: [],
    setup({ options }) {
      return {
        extension: {
          limit: options.limit,
        },
        onFrame() {},
      }
    },
  })
  const shortcut = createPluginTester(plugin, {
    rules: {
      limit: 2,
    },
  })
  const tuple = createPluginTester([plugin, createTap()], {
    rules: {
      limit: 3,
    },
  })
  const named = createPluginTester({
    plugins: [plugin, createLongPress(), createTap()],
    rules: [createRaceRule('longPress', 'tap')],
    recordEvents: [],
    options: {
      rules: {
        limit: 0,
      },
    },
  })

  expect(shortcut.gesture.extensions.rules.limit).toBe(2)
  expect(tuple.gesture.extensions.rules.limit).toBe(3)
  expect(named.gesture.extensions.rules.limit).toBe(0)
  named.press()
  expect(named.clock.getPendingCount()).toBe(1)
  named.release()
  named.assertEvents([])
  named.destroy()
  tuple.destroy()
  shortcut.destroy()
})

it('ignores inherited options, recording selections and composition rules', () => {
  const config = {
    plugins: [
      createLongPress({
        delay: 30,
      }),
    ] as const,
  }

  Object.setPrototypeOf(config, {
    options: {
      longPress: {
        delay: 10,
      },
    },
    recordEvents: [],
    rules: 'invalid',
  })
  const tester = createPluginTester(config)

  tester.press()
  tester.advance(29)
  expect(tester.events).toHaveLength(0)
  tester.advance(1)
  tester.assertEvents(['longPress'])
  tester.destroy()
})
