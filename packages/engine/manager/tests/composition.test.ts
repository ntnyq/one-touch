import { defineRecognizer } from '@one-touch/plugin'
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
const high = defineRecognizer({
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
const low = defineRecognizer({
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
  const plugin = defineRecognizer({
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
