import { definePlugin, event } from '@one-touch/plugin'
import { expect, it, vi } from 'vitest'
import { createLogicalClock, createManager, TRACE } from '../src/index.ts'
import type { GestureTrace } from '../src/index.ts'

it('records setup rollback in reverse order without replacing the original error', () => {
  const timeline: GestureTrace[] = []
  const error = new Error('setup')
  const order: string[] = []
  const first = definePlugin({
    name: 'first',
    events: [],
    setup() {
      return {
        onStart() {},
        destroy: () => order.push('first'),
      }
    },
  })
  const second = definePlugin({
    name: 'second',
    events: [],
    setup({ onDispose }) {
      onDispose(() => order.push('outer'))
      onDispose(() => {
        order.push('inner')

        throw new Error('cleanup')
      })

      throw error
    },
  })

  let thrown: unknown

  try {
    createManager({
      plugins: [first, second],
      lifecycleNow: () => 0,
      trace(entry) {
        timeline.push(entry)

        throw new Error('diagnostic')
      },
    })
  } catch (cause) {
    thrown = cause
  }

  expect(thrown).toBe(error)
  expect(order).toStrictEqual(['inner', 'outer', 'first'])
  expect(
    timeline
      .filter(entry => entry.kind === TRACE.lifecycle)
      .map(({ plugin, phase, outcome }) => [plugin, phase, outcome]),
  ).toStrictEqual([
    ['first', 'setup', 'success'],
    ['second', 'setup', 'error'],
    ['second', 'destroy', 'error'],
    ['first', 'destroy', 'success'],
  ])
})

it('preserves subscriber failures and measures recovery without retaining errors', () => {
  const timeline: GestureTrace[] = []
  const error = new Error('private')
  const plugin = definePlugin({
    name: 'probe',
    events: {
      signal: event<number>(),
    },
    setup({ emit }) {
      return {
        onStart: () => emit('signal', 1),
        reset() {
          throw new Error('reset')
        },
      }
    },
  })
  const manager = createManager({
    plugins: [plugin],
    trace: entry => timeline.push(entry),
    lifecycleNow: () => 0,
    onSignal() {
      throw error
    },
  })
  const point = {
    id: 0,
    x: 0,
    y: 0,
  }

  let thrown: unknown

  try {
    manager.feed({
      type: 'start',
      timeStamp: 42,
      points: [point],
      changedPoints: [point],
    })
  } catch (cause) {
    thrown = cause
  }

  expect(thrown).toBe(error)
  expect(
    timeline
      .filter(entry => entry.kind === TRACE.lifecycle)
      .filter(entry => entry.outcome === 'error')
      .map(entry => entry.phase),
  ).toStrictEqual(['onStart', 'reset'])
  expect(JSON.stringify(timeline)).not.toContain('private')
  manager.destroy()
})

it('ignores unavailable or reversed samples while timing a failed task', () => {
  const timeline: GestureTrace[] = []
  const timer = createLogicalClock()
  const now = vi
    .fn<() => number>(() => 7)
    .mockImplementationOnce(() => {
      throw new Error('missing clock')
    })
    .mockReturnValueOnce(8)
    .mockReturnValueOnce(10)
    .mockReturnValueOnce(9)
  const error = new Error('task')
  const plugin = definePlugin({
    name: 'delayed',
    events: [],
    setup({ schedule }) {
      return {
        onStart() {
          schedule(25, () => {
            throw error
          })
        },
      }
    },
  })
  const manager = createManager({
    plugins: [plugin],
    clock: timer.clock,
    lifecycleNow: now,
    trace: entry => timeline.push(entry),
  })
  const point = {
    x: 0,
    y: 0,
    id: 0,
  }

  manager.feed({
    type: 'start',
    timeStamp: 0,
    points: [point],
    changedPoints: [point],
  })
  expect(() => Array.from(timer.advanceTo(25))).toThrow(error)
  expect(
    timeline.filter(entry => entry.kind === TRACE.lifecycle),
  ).toStrictEqual([
    {
      kind: 'lifecycle',
      plugin: 'delayed',
      phase: 'timer',
      timeStamp: 25,
      durationMs: 0,
      outcome: 'error',
    },
    {
      kind: 'lifecycle',
      plugin: 'delayed',
      phase: 'reset',
      timeStamp: 25,
      durationMs: 0,
      outcome: 'success',
    },
  ])
  manager.destroy()
})
