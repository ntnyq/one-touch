import {
  createExclusiveRule,
  createRaceRule,
  createSequenceRule,
  createSimultaneousRule,
} from '@one-touch/manager'
import { createLongPress, createPan, createTap } from '@one-touch/recognizers'
import { definePlugin, event } from 'one-touch/plugin'
import { expect, expectTypeOf, it } from 'vitest'
import { createPluginTester } from '../src/index.ts'

const source = definePlugin({
  name: 'source',
  defaults: {
    initial: 1,
  },
  options: {
    initial: 10,
  },
  events: {
    sample: event<number>(),
    summary: event<{ total: number }>(),
  },
  setup({ emit, options }) {
    let count = options.initial

    return {
      extension: {
        read: () => count,
      },
      onStart() {
        emit('sample', count++)
      },
      onEnd() {
        emit('summary', {
          total: count,
        })
      },
    }
  },
})

it('checks complete histories and returns the first matching typed payload without consuming events', () => {
  const tester = createPluginTester(source, {
    source: {
      initial: 0,
    },
  })

  tester.assertEvents([])
  tester.assertEventCount('sample', 0)
  expect(() => tester.assertEvent('sample')).toThrow(
    'No matching event: sample',
  )
  tester.tap()
  tester.reset()
  tester.tap()
  tester.assertEvents(['sample', 'summary', 'sample', 'summary'])
  tester.assertEventCount('sample', 2)
  expect(tester.assertEvent('sample')).toBe(0)
  expect(tester.assertEvent('sample', value => value > 0)).toBe(1)
  const result = tester.assertEvent('summary', payload => payload.total === 2)

  expectTypeOf(result).toEqualTypeOf<{ total: number }>()
  expect(result.total).toBe(2)
  expect(tester.events).toHaveLength(4)
  tester.destroy()
})

it('reports missing, extra, reordered and nonmatching events', () => {
  const tester = createPluginTester(source)

  tester.tap()
  expect(() => tester.assertEvents(['summary', 'sample'])).toThrow(
    'Expected events ["summary","sample"], received ["sample","summary"]',
  )
  expect(() => tester.assertEvents(['sample'])).toThrow('Expected events')
  expect(() => tester.assertEvents(['sample', 'summary', 'sample'])).toThrow(
    'Expected events',
  )
  expect(() => tester.assertEventCount('summary', 0)).toThrow(
    'Expected 0 occurrences of summary, received 1',
  )
  expect(() => tester.assertEvent('sample', value => value === 1)).toThrow(
    'No matching event: sample',
  )
  tester.destroy()
})

it('checks current extensions after replacing the installation', () => {
  const tester = createPluginTester(source)
  const first = tester.assertExtension(
    'source',
    extension => extension.read() === 10,
  )

  tester.gesture.updateOptions({
    source: {
      initial: 4,
    },
  })
  const next = tester.assertExtension(
    'source',
    extension => extension.read() === 4,
  )

  expectTypeOf(next.read()).toEqualTypeOf<number>()
  expect(next).not.toBe(first)
  expect(next).toBe(tester.gesture.extensions.source)
  expect(() =>
    tester.assertExtension('source', extension => extension.read() === 10),
  ).toThrow('Unexpected extension state: source')
  // @ts-expect-error No tap extension was installed.
  expect(() => tester.assertExtension('tap', () => true)).toThrow(
    'Missing plugin extension: tap',
  )
  tester.destroy()
})

it('uses a tap-specific double-tap override for the logical deadline', () => {
  const tester = createPluginTester(
    createTap({
      doubleTap: {
        interval: 100,
      },
    }),
    {
      tap: {
        doubleTap: {
          interval: 30,
        },
      },
    },
  )

  tester.tap()
  tester.advance(29)
  tester.assertExtension('tap', tap => tap.hasPendingTap())
  tester.assertEventCount('singleTap', 0)
  tester.advance(1)
  tester.assertExtension('tap', tap => !tap.hasPendingTap())
  tester.assertEvents(['tap', 'singleTap'])
  expect(tester.clock.getPendingCount()).toBe(0)
  tester.destroy()
})

it('observes only delivered events and the losing recognizer state under a race', () => {
  const tester = createPluginTester({
    plugins: [createPan(), createLongPress()],
    options: {
      pan: {
        threshold: 8,
      },
      longPress: {
        delay: 300,
        tolerance: 20,
      },
    },
    rules: [createRaceRule('pan', 'longPress')],
  })

  tester.press()
  tester.assertExtension('longPress', hold => hold.isPending())
  tester.move({
    x: 12,
  })
  tester.assertExtension('longPress', hold => !hold.isPending())
  tester.advance(300)
  tester.release()
  tester.assertEvents(['panStart', 'pan', 'panEnd'])
  tester.assertEventCount('longPress', 0)
  expect(
    tester.assertEvent('pan', frame => frame.movement.x === 12).center.x,
  ).toBe(12)
  tester.destroy()
})

it('preserves local payloads and extension names under simultaneous recognition', () => {
  const tester = createPluginTester({
    plugins: [source, createLongPress()],
    rules: [createSimultaneousRule('source', 'longPress')],
    options: {
      longPress: {
        delay: 20,
      },
    },
  })

  tester.press({
    x: 7,
  })
  tester.advance(19)
  tester.assertEvents(['sample'])
  tester.advance(1)
  tester.assertEvents(['sample', 'longPress'])
  expect(tester.assertEvent('longPress').center.x).toBe(7)
  tester.assertExtension('source', counter => counter.read() === 11)

  function checkTypes() {
    // @ts-expect-error Only registered events can appear in a sequence.
    tester.assertEvents(['tap'])
    // @ts-expect-error A plugin name is not an event.
    tester.assertEventCount('source', 0)
    // @ts-expect-error Local sample payloads are numeric.
    tester.assertEvent('sample', (value: string) => value.length > 0)
    // @ts-expect-error Extension checks are scoped to their plugin.
    tester.assertExtension('source', (hold: { isPending: () => boolean }) =>
      hold.isPending(),
    )
    const settings = {
      tap: {
        doubleTap: {
          interval: 30,
        },
      },
    }

    // @ts-expect-error Double tap settings require the tap registration.
    createPluginTester(source, settings)
  }

  expectTypeOf(checkTypes).toBeFunction()
  tester.destroy()
})

it('asserts exclusive events only after the higher priority recognizer withdraws', () => {
  const tester = createPluginTester({
    plugins: [source, createLongPress()],
    rules: [createExclusiveRule('longPress', 'source')],
  })

  tester.press()
  tester.assertEvents([])
  tester.release()
  tester.assertEvents(['sample', 'summary'])
  expect(tester.assertEvent('sample')).toBe(10)
  tester.destroy()
})

it('rejects early emissions when the first stage has not activated', () => {
  const tester = createPluginTester({
    plugins: [source, createLongPress()],
    rules: [createSequenceRule('longPress', 'source')],
    options: {
      longPress: {
        delay: 30,
      },
    },
  })

  tester.press()
  tester.assertEventCount('sample', 0)
  tester.advance(30)
  tester.release()
  tester.assertEvents(['longPress'])
  expect(tester.traces).toContainEqual(
    expect.objectContaining({
      plugin: 'source',
      reason: 'Prerequisite failed',
    }),
  )
  tester.destroy()
})
