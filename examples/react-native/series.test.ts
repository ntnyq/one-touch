import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { report } from './metrics.ts'
import type { Report, Scenario } from './metrics.ts'
import { readBatch, readLimits } from './readReport.ts'
import { advance, begin, compare, receive, summarizeBatch } from './series.ts'
import type { Batch, Lab, Plan } from './series.ts'

const plan: Plan = {
  scenario: 'Baseline',
  hz: 60,
  device: 'device-a',
  build: 'a',
  platform: 'ios',
  version: '18',
  development: false,
  rounds: 3,
  warmup: false,
}

function sample(ms = 20, scenario: Scenario = 'Baseline') {
  const frames = Array.from(
    {
      length: Math.ceil(4000 / ms) + 1,
    },
    (_, index) => ({
      timestamp: index * ms,
      wall: index * ms,
      x: index,
    }),
  )

  return report({
    scenario,
    hz: 60,
    frames,
    events: {
      animation: 'completed',
      pans: 0,
      holds: 0,
    },
    block:
      scenario === 'Block JS'
        ? {
            start: 1000,
            end: 1750,
          }
        : null,
  })
}

function batch(round = sample()): Batch {
  return {
    ...begin(plan).batch,
    scenario: round.scenario,
    samples: [round, round, round],
  }
}

function modify(values: Partial<NonNullable<Report['total']>>) {
  const round = sample()

  if (!round.total) {
    throw new Error('Expected frames')
  }

  return {
    ...round,
    total: {
      ...round.total,
      ...values,
    },
  }
}

test('excludes warm-up, accepts each round once and preserves the last completed batch on cancellation', () => {
  const first = begin({
    ...plan,
    warmup: true,
  })
  const initial: Lab = {
    session: first,
    result: batch(),
  }
  const warmed = receive(initial, first, sample(100))

  expect(warmed.session?.batch.samples).toHaveLength(0)
  expect(receive(warmed, first, sample())).toBe(warmed)
  const partial = receive(warmed, warmed.session, sample())
  const stopped = receive(partial, partial.session, null)

  expect(stopped.result).toBe(initial.result)
  expect(receive(stopped, partial.session, sample())).toBe(stopped)
  const second = receive(partial, partial.session, sample())
  const done = receive(second, second.session, sample())

  expect(done.session).toBeNull()
  expect(done.result?.samples).toHaveLength(3)
  expect(done.result?.samples.map(row => row.total?.fps)).toStrictEqual([
    50, 50, 50,
  ])
})

test('rejects a mixed sample or a callback beyond the configured round count', () => {
  const session = begin({
    ...plan,
    rounds: 1,
  })

  expect(() => advance(session, sample(20, 'Race'))).toThrow(RangeError)
  expect(() =>
    advance(session, {
      ...sample(),
      hz: 90,
    }),
  ).toThrow(RangeError)
  expect(() => advance(advance(session, sample()), sample())).toThrow(
    RangeError,
  )
})

test('summarizes round medians without hiding the worst gap', () => {
  const set = batch()

  set.samples = [sample(10), sample(100), sample(20)]
  const summary = summarizeBatch(set)

  expect(summary.median).toMatchObject({
    fps: 50,
    p95: 20,
    max: 20,
    slowPercent: 0,
  })
  expect(summary.worstGap).toBe(100)
  set.samples = [sample(10), sample(20), sample(40), sample(80)]
  expect(summarizeBatch(set).median?.fps).toBe(37.5)
})

test('isolates rejected rounds and never passes a missing or partial recording', () => {
  const set = batch()

  set.samples = [
    sample(),
    {
      ...sample(),
      total: null,
    },
    sample(40),
  ]
  expect(summarizeBatch(set)).toMatchObject({
    valid: 2,
    rejected: [
      {
        round: 2,
        reason: 'Incomplete window',
      },
    ],
  })
  expect(compare(batch(), set).status).toBe('inconclusive')
  const short = {
    ...batch(),
    rounds: 1,
    samples: [sample()],
  }

  expect(compare(short, short).status).toBe('inconclusive')
  expect(
    summarizeBatch(
      batch(
        modify({
          moving: 1,
        }),
      ),
    ).median,
  ).toBeNull()
})

test('excludes mixed and opposite race winners, and missing interruptions', () => {
  const race = sample(20, 'Race')
  const pan = {
    ...race,
    events: {
      ...race.events,
      pans: 1,
    },
  }
  const hold = {
    ...race,
    events: {
      ...race.events,
      holds: 1,
    },
  }
  const set = batch(pan)

  expect(compare(set, batch(hold)).status).toBe('inconclusive')
  set.samples = [pan, hold, pan]
  expect(summarizeBatch(set).issues).toContain('Mixed race winners')
  expect(summarizeBatch(batch(sample(20, 'Interrupt'))).valid).toBe(0)
})

test('requires comparable device and sampling settings but allows a different build label', () => {
  const ref = batch()

  expect(
    compare(ref, {
      ...ref,
      build: 'b',
    }).status,
  ).toBe('pass')

  for (const change of [
    {
      device: 'b',
    },
    {
      device: '',
    },
    {
      hz: 90,
    },
    {
      warmup: true,
    },
    {
      development: true,
    },
    {
      platform: 'android',
    },
    {
      version: '19',
    },
    {
      scenario: 'Interrupt' as const,
    },
    {
      rounds: 5,
    },
  ]) {
    expect(
      compare(ref, {
        ...ref,
        ...change,
      }).status,
    ).toBe('inconclusive')
  }
})

test('applies strict percentage thresholds and percentage points in the correct direction', () => {
  const ref = batch()
  const edge = batch(
    modify({
      fps: 47.5,
      p95: 23,
      max: 25,
      slow: 4,
    }),
  )

  expect(compare(ref, edge).status).toBe('pass')
  const degraded = batch(
    modify({
      fps: 47.4,
      p95: 23.1,
      max: 25.1,
      slow: 5,
    }),
  )
  const result = compare(ref, degraded)

  expect(result.status).toBe('regression')
  expect(
    result.changes.filter(row => row.bad).map(row => row.metric),
  ).toStrictEqual(['fps', 'p95', 'max', 'slowPercent'])
  expect(
    result.changes.find(row => row.metric === 'slowPercent'),
  ).toMatchObject({
    percent: null,
    unit: 'pp',
    change: 2.5,
  })
  expect(compare(degraded, ref).status).toBe('pass')
  expect(
    compare(
      ref,
      edge,
      readLimits({
        fps: 0,
      }),
    ).status,
  ).toBe('regression')
})

test('distinguishes stalled UI work from partial JS windows', () => {
  const round = sample(20, 'Block JS')
  const base = batch(round)
  const stopped = batch({
    ...round,
    blockedFps: 0,
    blockedFrames: 0,
    blocked: null,
  })

  expect(
    compare(base, stopped)
      .changes.filter(row => row.bad)
      .map(row => row.metric),
  ).toStrictEqual(['blockedFps', 'changesPerSecond'])
  expect(
    compare(
      base,
      batch({
        ...round,
        blockedFps: null,
      }),
    ).status,
  ).toBe('inconclusive')
  expect(
    compare(
      base,
      batch({
        ...round,
        blockedMs: 80,
      }),
    ).status,
  ).toBe('inconclusive')
})

test('validates raw samples and ignores saved decisions', () => {
  const ref = batch(sample(20, 'Block JS'))
  const input = {
    batch: ref,
    summary: {
      valid: 0,
    },
    comparison: {
      status: 'regression',
    },
  }

  expect(readBatch(input)).toStrictEqual(ref)

  for (const value of [
    null,
    [],
    {},
    {
      batch: {
        ...ref,
        rounds: 5,
      },
    },
    {
      batch: {
        ...ref,
        format: 2,
      },
    },
    {
      batch: {
        ...ref,
        samples: [null, null, null],
      },
    },
    {
      batch: batch(
        modify({
          fps: 9,
        }),
      ),
    },
    {
      batch: batch(
        modify({
          slow: -1,
        }),
      ),
    },
  ]) {
    expect(() => readBatch(value)).toThrow(Error)
  }

  for (const limits of [
    {
      fps: -1,
    },
    {
      p95: Infinity,
    },
    {
      max: '25',
    },
    {
      unrecognized: 1,
    },
  ]) {
    expect(() => readLimits(limits)).toThrow(Error)
  }
})

function run(...args: string[]) {
  return spawnSync(
    process.execPath,
    ['examples/react-native/compare.mts', ...args],
    {
      encoding: 'utf8',
    },
  )
}

test('CLI exports JSON and returns 0, 1 or 2 for stable, regressed or unusable reports', () => {
  const root = mkdtempSync(join(tmpdir(), 'one-touch-bench-'))

  function save(name: string, value: unknown) {
    const path = join(root, name)

    writeFileSync(path, JSON.stringify(value))

    return path
  }

  try {
    const ref = save('ref.json', {
      batch: batch(),
    })
    const slow = save('slow.json', {
      batch: batch(sample(21)),
    })
    const mismatch = save('other.json', {
      batch: {
        ...batch(),
        device: 'b',
      },
    })

    expect(run(ref).status).toBe(0)
    const stable = run(ref, ref)

    expect(stable.status).toBe(0)
    expect(JSON.parse(stable.stdout)).toMatchObject({
      comparison: {
        status: 'pass',
      },
    })
    expect(run(ref, slow).status).toBe(0)
    expect(
      run(
        ref,
        slow,
        save('limits.json', {
          fps: 1,
        }),
      ).status,
    ).toBe(1)
    expect(run(ref, mismatch).status).toBe(2)
    expect(run(ref, save('bad.json', {})).status).toBe(2)
  } finally {
    rmSync(root, {
      recursive: true,
      force: true,
    })
  }
})
