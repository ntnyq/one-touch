import { createRaceRule } from '@one-touch/manager'
import type { PluginRegistration } from '@one-touch/manager'
import {
  createLongPress,
  createMultiTap,
  createTap,
} from '@one-touch/recognizers'
import { definePlugin, event } from 'one-touch/plugin'
import { expect, expectTypeOf, it, vi } from 'vitest'
import { createPluginTester } from '../src/index.ts'

const source = definePlugin({
  name: 'source',
  defaults: {
    initial: 0,
  },
  events: {
    sample: event<number>(),
  },
  setup({ emit, options }) {
    let value = options.initial

    return {
      extension: {
        read: () => value,
      },
      onStart() {
        emit('sample', ++value)
      },
    }
  },
})
const tap = createTap()
const observer = definePlugin({
  name: 'observer',
  requires: [source],
  optional: [tap],
  events: {
    result: event<{ count: number }>(),
  },
  setup({ getExtension, subscribe, emit, debug }) {
    const counter = getExtension('source')

    subscribe('sample', value => {
      debug('sample', value)
      emit('result', {
        count: counter.read(),
      })
    })

    return {
      extension: {
        hasTap: () => getExtension('tap') !== undefined,
      },
    }
  },
})

it('records provider and derived events in order and preserves local types', () => {
  const tester = createPluginTester([source, observer])
  const { gesture, events } = tester
  const counts: number[] = []

  gesture.once('result', payload => counts.push(payload.count))
  gesture.subscribe('sample', value => counts.push(value))
  tester.press()
  expect(events).toStrictEqual([
    {
      name: 'sample',
      payload: 1,
    },
    {
      name: 'result',
      payload: {
        count: 1,
      },
    },
  ])
  type Entry = (typeof events)[number]
  expectTypeOf<Entry['name']>().toEqualTypeOf<'sample' | 'result'>()
  expectTypeOf<
    Extract<Entry, { name: 'sample' }>['payload']
  >().toEqualTypeOf<number>()
  expectTypeOf<Extract<Entry, { name: 'result' }>['payload']>().toEqualTypeOf<{
    count: number
  }>()
  expectTypeOf(gesture.extensions.source.read()).toEqualTypeOf<number>()
  expectTypeOf(gesture.extensions.observer.hasTap()).toEqualTypeOf<boolean>()
  expect(gesture.extensions.observer.hasTap()).toBe(false)
  expect(tester.traces.map(entry => entry.kind)).toStrictEqual([
    'input',
    'event',
    'debug',
    'event',
  ])
  tester.reset()
  gesture.updateOptions({
    source: {
      initial: 4,
    },
  })
  tester.press()
  expect(gesture.extensions.source.read()).toBe(5)
  expect(counts).toStrictEqual([1, 1, 5])
  expect(events).toHaveLength(4)
  tester.destroy()
})

it('includes installed optional providers and narrows built-in events', () => {
  const plugins = [source, tap, observer] as const
  const tester = createPluginTester(plugins)

  tester.tap({
    x: 7,
  })
  expect(tester.gesture.extensions.observer.hasTap()).toBe(true)
  expect(
    tester.events.find(entry => entry.name === 'tap')?.payload.center.x,
  ).toBe(7)
  expect(tester.gesture.extensions.tap.hasPendingTap()).toBe(true)
  tester.destroy()
  expect(tester.clock.getPendingCount()).toBe(0)
})

it('shares the logical clock and cancels dependency timers on reset', () => {
  const tester = createPluginTester([
    createLongPress({
      delay: 50,
    }),
    createMultiTap(),
  ])

  tester.press()
  expect(tester.gesture.extensions.longPress.isPending()).toBe(true)
  tester.advance(49)
  tester.reset()
  tester.advance(1)
  expect(tester.events).toStrictEqual([])
  tester.press()
  tester.advance(50)
  expect(tester.events.map(entry => entry.name)).toStrictEqual(['longPress'])
  tester.destroy()
})

it('rejects invalid literal registrations and uninstalled capabilities at compile time', () => {
  const tester = createPluginTester([source, observer])

  function check() {
    // @ts-expect-error Missing required dependency in the single-plugin form.
    createPluginTester(observer)
    // @ts-expect-error Missing required dependency.
    createPluginTester([observer])
    // @ts-expect-error The provider must precede its consumer.
    createPluginTester([observer, source])
    // @ts-expect-error Installed optional providers also come first.
    createPluginTester([source, observer, tap])
    // @ts-expect-error Duplicate registration.
    createPluginTester([source, source])

    // @ts-expect-error Optional tap is absent.
    tester.gesture.once('tap', () => {})
    // @ts-expect-error The source emits numbers.
    tester.gesture.subscribe('sample', (value: string) => value)
    // @ts-expect-error No implicit preset extensions.
    expectTypeOf(tester.gesture.extensions.tap).toBeObject()
  }

  expectTypeOf(check).toBeFunction()
  tester.destroy()
})

it('checks widened arrays and object identity before any setup', () => {
  const setup = vi.fn<() => { onStart: () => void }>(() => ({
    onStart() {},
  }))
  const first = definePlugin({
    name: 'first',
    events: [],
    setup,
  })
  const install = (...plugins: PluginRegistration[]) =>
    createPluginTester([first, ...plugins])

  expect(() => install(observer)).toThrow(
    'Missing dependency for observer: source',
  )
  expect(() => install(observer, source)).toThrow(
    'Install source before observer',
  )
  expect(() => install(source, observer, tap)).toThrow(
    'Install tap before observer',
  )
  expect(() => install(source, source)).toThrow(
    'Invalid or duplicate plugin: source',
  )
  expect(() =>
    install(
      {
        ...source,
      },
      observer,
    ),
  ).toThrow('Mismatched dependency for observer: source')
  expect(setup).not.toHaveBeenCalled()
})

it('applies initial overrides before setup and arbitrates events on the test clock', () => {
  const plugins = [source, createLongPress()] as const
  const tester = createPluginTester({
    plugins,
    options: {
      source: {
        initial: 6,
      },
      longPress: {
        delay: 30,
      },
    },
    rules: [createRaceRule('source', 'longPress')],
  })

  tester.press()
  tester.advance(30)
  expect(tester.gesture.extensions.source.read()).toBe(7)
  expect(tester.events).toStrictEqual([
    {
      name: 'sample',
      payload: 7,
    },
  ])
  expect(tester.traces).toContainEqual(
    expect.objectContaining({
      kind: 'failure',
      plugin: 'longPress',
    }),
  )
  tester.destroy()
})

it('checks settings and rules against the registrations alone', () => {
  const plugins = [source, observer] as const

  function check() {
    const settings = {
      source: {
        initial: '6',
      },
    }
    const extra = {
      tap: {},
    }
    const invalidRule = {
      plugins,
      rules: [createRaceRule('sample', 'observer')],
    }
    const invalidSingleRule = {
      rules: [createRaceRule('source', 'tap')],
    }
    const diagnostics = {
      trace: () => {},
    }

    // @ts-expect-error The local default declares a numeric initial value.
    createPluginTester(source, settings)
    // @ts-expect-error Settings cannot register another plugin.
    createPluginTester(plugins, extra)
    // @ts-expect-error The event name is not the plugin name.
    createPluginTester(invalidRule)
    // @ts-expect-error Composition rules require the object form.
    createPluginTester(source, invalidSingleRule)
    // @ts-expect-error Options cannot satisfy a missing dependency.
    createPluginTester(observer, {})
    // @ts-expect-error Options cannot change registration order.
    createPluginTester([observer, source], {})
    // @ts-expect-error The tester owns the trace collector.
    createPluginTester(source, diagnostics)
  }

  expectTypeOf(check).toBeFunction()
})

it('validates rule names at runtime for widened registrations', () => {
  const plugins: PluginRegistration[] = [source, tap]

  expect(() =>
    createPluginTester({
      plugins,
      rules: [createRaceRule('source', 'missing')],
    }),
  ).toThrow('Unknown, observing or repeated recognizer: missing')
})
