import { definePlugin } from '@one-touch/plugin'
import type { PluginDebugValue } from '@one-touch/plugin'
import { createPluginTester } from '@one-touch/test-utils'
import { expect, expectTypeOf, it } from 'vitest'
import { TRACE } from '../src/index.ts'

it('traces scalar measurements in dispatch order with logical timestamps', () => {
  const tester = createPluginTester(
    definePlugin({
      name: 'position',
      events: [],
      setup({ debug, schedule, onDispose, onReset }) {
        debug('setup', true)
        onReset(() => debug('reset', true))
        onDispose(() => debug('destroy', true))

        return {
          onStart(frame) {
            debug('x', frame.center.x)
            debug('moving', false)
            debug('previous', null)
            // @ts-expect-error A frame cannot be kept in the trace.
            debug('frame', frame)
            debug('invalid', Number.NaN)
            schedule(10, () => debug('phase', 'ready'))
          },
        }
      },
    }),
  )

  tester.press({
    x: 4,
  })
  tester.advance(10)
  tester.reset()
  tester.destroy()
  const entries = tester.traces.filter(entry => entry.kind === TRACE.debug)

  expectTypeOf(entries[0]!.value).toEqualTypeOf<PluginDebugValue>()
  expect(entries).toStrictEqual([
    {
      kind: 'debug',
      plugin: 'position',
      label: 'x',
      value: 4,
      timeStamp: 0,
    },
    {
      kind: 'debug',
      plugin: 'position',
      label: 'moving',
      value: false,
      timeStamp: 0,
    },
    {
      kind: 'debug',
      plugin: 'position',
      label: 'previous',
      value: null,
      timeStamp: 0,
    },
    {
      kind: 'debug',
      plugin: 'position',
      label: 'phase',
      value: 'ready',
      timeStamp: 10,
    },
  ])
  expect(tester.events).toStrictEqual([])
})

it('stops tracing after an interruption and cancels outstanding diagnostics', () => {
  const tester = createPluginTester(
    definePlugin({
      name: 'observer',
      events: [],
      setup({ debug, schedule }) {
        return {
          onStart() {
            schedule(10, () => debug('timer', true))
            debug('before', true)
            interrupt()
            debug('after', true)
          },
        }
      },
    }),
  )

  function interrupt() {
    tester.reset()
  }

  tester.press()
  tester.advance(20)
  expect(tester.traces.map(entry => entry.kind)).toStrictEqual([
    'input',
    'debug',
    'reset',
  ])
  tester.destroy()
})
