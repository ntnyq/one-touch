import { definePlugin } from '@one-touch/plugin'
import { createInput, createTestClock } from '@one-touch/test-utils'
import { it, expect, vi } from 'vitest'
import {
  createManager,
  createExclusiveRule,
  createRaceRule,
} from '../src/index.ts'

const point = {
  x: 0,
  y: 0,
  id: 1,
}
const start = createInput('start', {
  points: [point],
})
const high = definePlugin({
  name: 'high',
  events: ['longPress'],
  setup({ fail }) {
    return {
      onFrame(frame) {
        if (frame.type === 'move') {
          fail()
        }
      },
    }
  },
})
const low = definePlugin({
  name: 'low',
  events: ['tap'],
  setup({ emit }) {
    return {
      onFrame(frame) {
        if (frame.isFirst) {
          emit('tap', frame)
        }
      },
    }
  },
})

it('releases pending events on explicit failure and isolates manager state', () => {
  const config = {
    plugins: [low, high],
    rules: [createExclusiveRule('high', 'low')],
  } as const
  const a = createManager(config)
  const b = createManager(config)
  const log = vi.fn<() => void>()

  a.subscribe('tap', log)
  b.subscribe('tap', log)
  a.feed(start)
  b.feed(start)
  expect(log).not.toHaveBeenCalled()
  a.feed({
    ...start,
    type: 'move',
  })
  expect(log).toHaveBeenCalledOnce()
  b.cancel()
  expect(log).toHaveBeenCalledOnce()
})
it('rejects overlapping or unknown groups before setup', () => {
  const setup = vi.fn<typeof low.setup>(low.setup)
  const plugins = [
    {
      ...low,
      setup,
    },
    high,
  ] as const

  expect(() =>
    createManager({
      plugins,
      rules: [
        createRaceRule('high', 'low'),
        createExclusiveRule('low', 'high'),
      ],
    }),
  ).toThrow('low')
  expect(() =>
    createManager({
      plugins,
      // @ts-expect-error Only installed plugin names may participate.
      rules: [createRaceRule('low', 'other')],
    }),
  ).toThrow('other')
  expect(setup).not.toHaveBeenCalled()
})

it('retains opt-in history only on silent release and still cancels its tasks', () => {
  const clock = createTestClock()
  const reset = vi.fn<() => void>()
  const plugin = definePlugin({
    name: 'history',
    events: ['tap'],
    setup({ schedule }) {
      return {
        shouldPreserveOnRelease: true,
        reset,
        onFrame() {
          schedule(500, () => {})
        },
      }
    },
  })
  const manager = createManager({
    clock,
    plugins: [plugin, high],
    rules: [createRaceRule('history', 'high')],
  })

  manager.feed(start)
  manager.feed({
    ...start,
    type: 'end',
    points: [],
  })
  expect(reset).not.toHaveBeenCalled()
  expect(clock.getPendingCount()).toBe(0)
  manager.reset()
  expect(reset).toHaveBeenCalledOnce()
  manager.destroy()
})

it.each([
  [false, []],
  [true, [1]],
] as const)(
  'limits task preservation to earlier wins with shouldPreserveOnRelease=%s',
  (preserve, expected) => {
    const clock = createTestClock()
    const fired: number[] = []
    const candidate = definePlugin({
      name: 'confirm',
      events: ['tap'],
      setup({ schedule, emit, fail }) {
        let round = 0

        return {
          shouldPreserveOnRelease: preserve,
          onStart() {
            const id = ++round

            schedule(100, () => fired.push(id))
          },
          onEnd(frame) {
            emit('tap', frame)
          },
          onMove() {
            fail()
          },
        }
      },
    })
    const manager = createManager({
      plugins: [candidate, high],
      clock,
      rules: [createRaceRule('confirm', 'high')],
    })

    manager.feed(start)
    manager.feed({
      ...start,
      type: 'end',
      points: [],
    })
    manager.feed(start)
    manager.feed({
      ...start,
      type: 'move',
    })
    clock.advance(100)
    expect(fired).toStrictEqual(expected)
    expect(clock.getPendingCount()).toBe(0)
    manager.destroy()
  },
)

it('stops the release frame when a deferred winner resets the manager', () => {
  const onInput = vi.fn<() => void>()
  const manager = createManager({
    plugins: [high, low],
    rules: [createExclusiveRule('high', 'low')],
    onInput,
  })
  const onTap = vi.fn<() => void>(() => manager.reset())

  manager.subscribe('tap', onTap)
  manager.feed(start)
  expect(onTap).not.toHaveBeenCalled()
  manager.feed({
    ...start,
    type: 'end',
    points: [],
  })
  expect(onTap).toHaveBeenCalledOnce()
  expect(onInput).toHaveBeenCalledOnce()
  expect(manager.feed(start)?.isFirst).toBe(true)
  manager.destroy()
})
