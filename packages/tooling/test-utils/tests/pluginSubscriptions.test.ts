import { createManager, createRaceRule } from '@one-touch/manager'
import type { GestureTrace, PluginRegistration } from '@one-touch/manager'
import { createLongPress, createTap } from '@one-touch/recognizers'
import { definePlugin, event } from 'one-touch/plugin'
import { expect, it, vi } from 'vitest'
import { createInput, createPluginTester } from '../src/index.ts'

const hold = createLongPress({
  delay: 300,
})

function dispatched(traces: GestureTrace[]) {
  return traces
    .filter(entry => entry.kind === 'event')
    .map(entry => entry.event)
}

it('skips unobserved holds even when inspecting traces and asserting history', () => {
  const tester = createPluginTester({
    plugins: [hold],
    recordEvents: [],
  })

  tester.assertEventCount('longPress', 0)
  expect(() => tester.assertEvent('longPress')).toThrow('No matching event')
  tester.press()
  expect(tester.clock.getPendingCount()).toBe(0)
  tester.advance(300)
  tester.release()
  tester.assertEvents([])
  expect(dispatched(tester.traces)).toStrictEqual([])
  tester.destroy()
  expect(tester.clock.getPendingCount()).toBe(0)
})

it('schedules a selected hold once and clears tasks on expiry, cancellation and disposal', () => {
  const tester = createPluginTester({
    plugins: [hold],
    recordEvents: ['longPress', 'longPress'],
  })

  tester.press()
  expect(tester.clock.getPendingCount()).toBe(1)
  tester.advance(299)
  tester.assertEvents([])
  tester.advance(1)
  expect(tester.clock.getPendingCount()).toBe(0)
  tester.assertEvents(['longPress'])
  expect(tester.assertEvent('longPress')).toBeDefined()
  tester.release()
  tester.press()
  expect(tester.clock.getPendingCount()).toBe(1)
  tester.cancel()
  expect(tester.clock.getPendingCount()).toBe(0)
  tester.press()
  expect(tester.clock.getPendingCount()).toBe(1)
  tester.destroy()
  expect(tester.clock.getPendingCount()).toBe(0)
  expect(dispatched(tester.traces)).toStrictEqual(['longPress'])
})

const consumer = definePlugin({
  name: 'consumer',
  requires: [hold],
  events: {
    observed: event<number>(),
  },
  setup({ subscribe, emit }) {
    subscribe('longPress', () => emit('observed', 1))

    return {
      onFrame() {},
    }
  },
})

const noListener = () => {}
const withListener = (
  manager: ReturnType<typeof createManager>,
  listener: () => void,
) => {
  manager.subscribe('longPress', listener)
}

it.each([
  {
    mode: 'none',
    registrations: [hold],
    rules: [],
    listen: noListener,
    calls: 0,
    expected: [],
    pending: 0,
  },
  {
    mode: 'application',
    registrations: [hold],
    rules: [],
    listen: withListener,
    calls: 2,
    expected: ['longPress'],
    pending: 1,
  },
  {
    mode: 'dependency',
    registrations: [hold, consumer],
    rules: [],
    listen: noListener,
    calls: 0,
    expected: ['longPress', 'observed'],
    pending: 1,
  },
  {
    mode: 'race',
    registrations: [hold, createTap()],
    rules: [createRaceRule('longPress', 'tap')],
    listen: noListener,
    calls: 0,
    expected: ['longPress'],
    pending: 1,
  },
])(
  'matches manager demand on the same clock for $mode',
  ({ registrations, rules, listen, calls, expected, pending }) => {
    const plugins: readonly PluginRegistration[] = registrations
    const tester = createPluginTester({
      plugins,
      rules,
      recordEvents: [],
    })
    const traces: GestureTrace[] = []
    const manager = createManager({
      plugins,
      rules,
      clock: tester.clock,
      trace: entry => traces.push(entry),
    })
    const listener = vi.fn<() => void>()

    listen(manager, listener)
    listen(tester.gesture, listener)

    tester.press()
    expect(tester.clock.getPendingCount()).toBe(pending)
    manager.feed(
      createInput('start', {
        points: [
          {
            id: 1,
            x: 0,
            y: 0,
          },
        ],
      }),
    )
    expect(tester.clock.getPendingCount()).toBe(2 * pending)
    tester.advance(300)
    expect(tester.clock.getPendingCount()).toBe(0)
    expect(listener).toHaveBeenCalledTimes(calls)
    expect(dispatched(traces)).toStrictEqual(expected)
    expect(dispatched(tester.traces)).toStrictEqual(expected)
    tester.assertEvents([])
    tester.assertEventCount('longPress', 0)
    manager.destroy()
    tester.destroy()
  },
)

it('records only a derived payload while the provider remains visible in traces', () => {
  const tester = createPluginTester({
    plugins: [hold, consumer],
    recordEvents: ['observed'],
  })

  tester.press()
  expect(tester.clock.getPendingCount()).toBe(1)
  tester.advance(300)
  tester.assertEvents(['observed'])
  expect(tester.assertEvent('observed')).toBe(1)
  expect(() => tester.assertEvent('longPress')).toThrow('No matching event')
  expect(dispatched(tester.traces)).toStrictEqual(['longPress', 'observed'])
  tester.destroy()
})

it('keeps plugin configuration separate and rejects unknown dynamic names before setup', () => {
  const setup = vi.fn<() => { onFrame: () => void }>(() => ({
    onFrame() {},
  }))
  const plugin = definePlugin({
    name: 'recordEvents',
    defaults: {
      value: 1,
    },
    events: [],
    setup,
  })
  const registrations: readonly PluginRegistration[] = [plugin]

  expect(() =>
    createPluginTester({
      plugins: registrations,
      recordEvents: ['unknown'],
    }),
  ).toThrow('Unknown event: unknown')
  expect(setup).not.toHaveBeenCalled()
  const tester = createPluginTester({
    plugins: [plugin],
    options: {
      recordEvents: {
        value: 2,
      },
    },
    recordEvents: [],
  })

  expect(tester.gesture.getPluginOptions('recordEvents').resolved.value).toBe(2)
  tester.destroy()
})

it('records tap without scheduling single-tap confirmation for unselected events', () => {
  const tester = createPluginTester({
    plugins: [createTap()],
    recordEvents: ['tap'],
  })

  tester.tap()
  tester.assertEvents(['tap'])
  tester.assertEventCount('singleTap', 0)
  expect(tester.clock.getPendingCount()).toBe(0)
  tester.destroy()
})

it('rejects a string in place of a recording list from JavaScript', () => {
  const config = {
    plugins: [hold],
    recordEvents: 'longPress',
  }

  // @ts-expect-error JavaScript callers may pass a single string.
  expect(() => createPluginTester(config)).toThrow(TypeError)
})

it('combines named settings, competition and a selective recording list', () => {
  const tester = createPluginTester({
    plugins: [hold, createTap()],
    options: {
      longPress: {
        delay: 50,
      },
    },
    rules: [createRaceRule('longPress', 'tap')],
    recordEvents: ['tap'],
  })

  tester.press()
  tester.advance(50)
  tester.release()
  tester.assertEvents([])
  expect(dispatched(tester.traces)).toStrictEqual(['longPress'])
  tester.destroy()
})

it('records all events by default with named options and both shortcuts', () => {
  const options = {
    longPress: {
      delay: 50,
    },
  }
  const plugins = [hold] as const

  for (const tester of [
    createPluginTester(hold, options),
    createPluginTester(plugins, options),
    createPluginTester({
      plugins,
      options,
    }),
  ]) {
    tester.press()
    expect(tester.clock.getPendingCount()).toBe(1)
    tester.advance(49)
    tester.assertEvents([])
    tester.advance(1)
    tester.assertEvents(['longPress'])
    tester.destroy()
  }
})
