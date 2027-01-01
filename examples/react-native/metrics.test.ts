import { expect, test } from 'vitest'
import { collect, outcome, report, stall } from './metrics.ts'
import type { Frame, Observations } from './metrics.ts'

const playback: Observations = {
  pans: 0,
  holds: 0,
  animation: 'completed',
}

function frame(timestamp: number): Frame {
  return {
    timestamp,
    wall: 10000 + timestamp,
    x: timestamp / 25,
  }
}

function measure(times: number[], hz = 60) {
  return report({
    scenario: 'Baseline',
    hz,
    frames: times.map(frame),
    events: playback,
    block: null,
  })
}

test.each([60, 90, 120])(
  'measures intervals rather than counting the initial sample at %i Hz',
  hz => {
    const times = Array.from(
      {
        length: hz + 1,
      },
      (_, i) => (1000 * i) / hz,
    )
    const { total } = measure(times, hz)

    expect(total?.fps).toBeCloseTo(hz)
    expect(total?.p95).toBeCloseTo(1000 / hz)
    expect(total?.slow).toBe(0)
    expect(total?.duration).toBe(1000)
  },
)

test('tracks the nearest-rank p95, worst stall and exact slow-frame threshold', () => {
  const times = Array.from(
    {
      length: 19,
    },
    (_, i) => i * 16,
  )
  const last = 18 * 16
  const samples = [...times, last + 25, last + 125]

  expect(measure(samples).total).toMatchObject({
    slow: 1,
    p95: 25,
    max: 100,
    intervals: 20,
  })
  expect(measure(samples, 120).total?.slow).toBe(20)
})

test('reports insufficient data and rejects malformed clocks or budgets', () => {
  expect(measure([0]).total).toBeNull()

  for (const hz of [0, -1, Infinity, Number.NaN]) {
    expect(() => measure([1, 2], hz)).toThrow(RangeError)
  }

  for (const time of [0, -1, Infinity, Number.NaN]) {
    expect(() => measure([0, time])).toThrow(RangeError)
  }
})

test('schedules one JS stall when a frame crosses one second, then finishes at four seconds', () => {
  const frames: Frame[] = []
  const actions = [400, 1399, 1410, 1420, 4399, 4400].map(time =>
    collect(frames, frame(time), true),
  )

  expect(actions).toStrictEqual([
    'sample',
    'sample',
    'block',
    'sample',
    'sample',
    'finish',
  ])
  expect(collect([frame(0)], frame(1000), false)).toBe('sample')
  expect(collect([frame(0)], frame(4000), true)).toBe('finish')
  let time = 0

  expect(stall(() => (time += 10))).toBeGreaterThanOrEqual(750)
})

test('counts UI motion only within the measured JS stall, excluding its end', () => {
  const frames = [900, 1000, 1020, 1040, 1750, 1800].map(frame)
  const run = {
    scenario: 'Block JS',
    hz: 60,
    events: playback,
    block: {
      start: 11000,
      end: 11750,
    },
  } as const
  const moving = report({
    ...run,
    frames,
  })

  expect(moving.blockedFps).toBe(4)
  expect(moving.blockedFrames).toBe(3)
  expect(moving.blockedMs).toBe(750)
  expect(moving.blocked).toMatchObject({
    fps: 50,
    moving: 2,
  })
  expect(moving.total?.max).toBe(710)
  const frozen = report({
    ...run,
    frames: frames.map(item => ({
      timestamp: item.timestamp,
      wall: item.wall,
      x: 0,
    })),
  })

  expect(frozen.blocked?.moving).toBe(0)
  expect(
    report({
      ...run,
      frames: [frame(900), frame(1800)],
    }).blocked,
  ).toBeNull()
})

test('race requires exactly one successful pan or hold', () => {
  const events = {
    ...playback,
    animation: 'idle',
  } as const

  expect(
    outcome('Race', {
      ...events,
      pans: 1,
    }),
  ).toBe('Pan won')
  expect(
    outcome('Race', {
      ...events,
      holds: 1,
    }),
  ).toBe('Hold won')

  for (const [pans, holds] of [
    [0, 0],
    [1, 1],
    [2, 0],
  ] as const) {
    expect(
      outcome('Race', {
        ...events,
        pans,
        holds,
      }),
    ).toContain('Repeat')
  }
})

test('a completed animation or a cancelled pan cannot pass interruption', () => {
  const cancelled = {
    ...playback,
    animation: 'cancelled',
  } as const

  expect(
    outcome('Interrupt', {
      ...cancelled,
      pans: 1,
    }),
  ).toBe('Pan interrupted animation')
  expect(outcome('Interrupt', cancelled)).toBe('Interruption not observed')
  expect(
    outcome('Interrupt', {
      ...playback,
      pans: 1,
    }),
  ).toBe('Interruption not observed')
  expect(outcome('Baseline', cancelled)).toBe('Playback incomplete')
})

test('distinguishes a fully stalled UI from an incomplete block window', () => {
  const run = {
    scenario: 'Block JS',
    hz: 60,
    events: playback,
    block: {
      start: 11000,
      end: 11750,
    },
  } as const
  const frames = [frame(900), frame(1800)]

  expect(
    report({
      ...run,
      frames,
    }).blockedFps,
  ).toBe(0)
  expect(
    report({
      ...run,
      frames: [frame(900), frame(1150)],
    }).blockedFps,
  ).toBeNull()
  expect(
    report({
      ...run,
      frames,
      block: null,
    }).blockedFps,
  ).toBeNull()
})
