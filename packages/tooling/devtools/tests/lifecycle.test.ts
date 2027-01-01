import { createManager, createRaceRule, TRACE } from '@one-touch/manager'
import { definePlugin, event } from '@one-touch/plugin'
import { expect, it, vi } from 'vitest'
import { createDebugger, createLiveDebugger, replay } from '../src/index.ts'

const point = {
  id: 1,
  x: 0,
  y: 0,
}
const start = {
  type: 'start',
  timeStamp: 0,
  points: [point],
  changedPoints: [point],
} as const
const end = {
  type: 'end',
  timeStamp: 30,
  points: [],
  changedPoints: [point],
} as const

it('groups inclusive timings by inventory and phase with nearest-rank P95', () => {
  const inspector = createDebugger()
  const live = createLiveDebugger()
  let now = 0
  const source = definePlugin({
    name: 'source',
    events: {
      value: event<string>(),
    },
    setup({ emit, debug }) {
      return {
        onStart() {
          now++
          debug('size', 2)
          emit('value', 'private payload')
          now++
        },
        onMove(frame) {
          now += frame.timeStamp
        },
        onFrame() {},
        onEnd() {},
        onCancel() {},
      }
    },
  })
  const reader = definePlugin({
    name: 'reader',
    requires: [source],
    events: [],
    setup({ subscribe }) {
      subscribe('value', () => {
        now += 3
      })

      return {}
    },
  })
  const manager = createManager({
    plugins: [source, reader],
    trace(entry) {
      inspector.trace(entry)
      live.trace(entry)
    },
    onInput: frame => live.onInput(frame),
    lifecycleNow: () => now,
  })

  inspector.clear()
  manager.feed({
    ...start,
    rawEvent: 'private event',
  })
  expect(live.getState().decisions).toMatchObject([
    {
      plugin: 'source',
      event: 'value',
    },
  ])
  expect(live.getState().debug).toMatchObject([
    {
      label: 'size',
      value: 2,
    },
  ])
  const timeline = inspector.getState().timeline

  expect(JSON.stringify(timeline)).not.toContain('private')
  expect(
    timeline.filter(entry => entry.kind === TRACE.lifecycle),
  ).toStrictEqual([
    {
      kind: 'lifecycle',
      timeStamp: 0,
      plugin: 'reader',
      phase: 'subscription',
      outcome: 'success',
      durationMs: 3,
    },
    {
      kind: 'lifecycle',
      timeStamp: 0,
      plugin: 'source',
      phase: 'onStart',
      outcome: 'success',
      durationMs: 5,
    },
    {
      kind: 'lifecycle',
      timeStamp: 0,
      plugin: 'source',
      phase: 'onFrame',
      outcome: 'success',
      durationMs: 0,
    },
  ])

  for (let timeStamp = 1; timeStamp <= 20; timeStamp++) {
    manager.feed({
      ...start,
      type: 'move',
      timeStamp,
    })
  }

  manager.feed(end)
  manager.feed({
    ...start,
    timeStamp: 31,
  })
  manager.cancel()
  manager.destroy()
  const rows = inspector.getPluginStats(manager.getPlugins())

  expect(rows[0]?.plugin).toBe('source')
  expect(rows.find(row => row.phase === 'onMove')).toStrictEqual({
    plugin: 'source',
    phase: 'onMove',
    count: 20,
    totalMs: 210,
    meanMs: 10.5,
    p95Ms: 19,
    maxMs: 20,
  })
  expect(rows.map(row => row.phase)).toStrictEqual(
    expect.arrayContaining(['onEnd', 'onCancel', 'reset', 'destroy']),
  )
  expect(rows.find(row => row.phase === 'onFrame')).toMatchObject({
    maxMs: 0,
  })
  inspector.clear()
  expect(inspector.getPluginStats()).toStrictEqual([])
})

async function runRecording(lifecycleNow?: () => number) {
  const inspector = createDebugger()
  const events: string[] = []
  const first = definePlugin({
    name: 'fast',
    events: {
      win: event<string>(),
    },
    setup({ schedule, emit }) {
      return {
        onStart() {
          schedule(10, () => emit('win', 'first'))
        },
        onEnd() {
          schedule(5, () => emit('win', 'after release'))
        },
      }
    },
  })
  const second = definePlugin({
    name: 'slow',
    events: {
      lose: event<string>(),
    },
    setup({ schedule, emit }) {
      return {
        onStart() {
          schedule(15, () => emit('lose', 'cancelled'))
        },
      }
    },
  })

  await replay(
    {
      version: 1,
      frames: [start, end],
    },
    clock =>
      createManager({
        plugins: [first, second],
        rules: [createRaceRule('fast', 'slow')],
        clock,
        trace: inspector.trace,
        ...(lifecycleNow && {
          lifecycleNow,
        }),
        onWin: value => events.push(value),
        onLose: value => events.push(value),
      }),
  )
  const { timeline } = inspector.getState()

  return {
    events,
    dispatch: timeline.filter(entry => entry.kind !== TRACE.lifecycle),
    calls: timeline.filter(entry => entry.kind === TRACE.lifecycle),
  }
}

it('preserves arbitration, deadlines and delivery order during replay', async () => {
  const plain = await runRecording()
  const timed = await runRecording(() => 123)

  expect(plain.calls).toStrictEqual([])
  expect(timed.dispatch).toStrictEqual(plain.dispatch)
  expect(timed.events).toStrictEqual(plain.events)
  expect(timed.events).toStrictEqual(['first', 'after release'])
  expect(
    timed.calls
      .filter(entry => entry.phase === 'timer')
      .map(entry => entry.timeStamp),
  ).toStrictEqual([10, 35])
})

it('does not read a supplied clock without a trace sink', () => {
  const lifecycleNow = vi.fn<() => number>(() => 0)
  const plugin = definePlugin({
    name: 'probe',
    events: [],
    setup() {
      return {
        onFrame() {},
      }
    },
  })
  const manager = createManager({
    plugins: [plugin],
    lifecycleNow,
  })

  manager.feed(start)
  manager.reset()
  manager.destroy()
  expect(lifecycleNow).not.toHaveBeenCalled()
})
