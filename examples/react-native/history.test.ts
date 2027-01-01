import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { archive, loadReport, pin, record } from './archive.mts'
import { charts } from './charts.mts'
import { synthetic } from './demo.mts'
import { analyze, evaluate } from './history.ts'
import { LIMITS, profile } from './series.ts'
import type { Batch } from './series.ts'

const ref = {
  name: 'ios',
  batch: synthetic('ios', 6, 16),
}
const current = synthetic('ios', 7, 16)
const android = synthetic('android', 6, 18)
const repeats = [1, 2, 3, 4, 5].map(day => synthetic('ios', day, 14 + day))

function temporary() {
  const dir = mkdtempSync(join(tmpdir(), 'native-lab-'))

  return {
    dir,
    clean() {
      rmSync(dir, {
        recursive: true,
        force: true,
      })
    },
  }
}

test('sorts unique points and isolates devices, settings and gesture winners', () => {
  const extra = {
    ...android,
    device: ref.batch.device,
  }
  const history = [
    synthetic('ios', 4, 18),
    extra,
    android,
    {
      ...current,
      hz: 120,
    },
    ...repeats,
    ref.batch,
  ]
  const result = analyze(ref, history)

  expect(result.points.map(p => p.started)).toStrictEqual(
    [...repeats, ref.batch].map(p => p.started),
  )
  expect(result.trend.find(t => t.metric === 'fps')).toMatchObject({
    first: 1000 / 15,
    last: 62.5,
    recentMedian: 1000 / 17,
  })
  expect(result.trend.some(t => t.metric === 'blockedFps')).toBe(false)
  expect(profile(current)).toBe(profile(ref.batch))
  expect(
    profile({
      ...current,
      warmup: false,
    }),
  ).not.toBe(profile(ref.batch))
  expect(() => analyze(ref, [synthetic('ios', 6, 17)])).toThrow(/Conflicting/)
})

test('calibrates only with five earlier or pinned repeats of the same build', () => {
  const old = {
    ...synthetic('ios', 4, 30),
    build: 'other',
  }
  const future = synthetic('ios', 8, 35)
  const history = [...repeats.slice(0, 3), old, future, android]
  const result = analyze(ref, history)

  expect(result.points).toHaveLength(6)
  expect(result.calibration).toStrictEqual({
    count: 4,
    calibrated: [],
    limits: LIMITS,
  })
  const calibrated = analyze(ref, repeats.slice(0, 4)).calibration

  expect(calibrated.count).toBe(5)
  expect(calibrated.limits.fps).toBe(10)
  expect(calibrated.limits.slowPercent).toBe(2)
  expect(calibrated.calibrated).not.toContain('blockedFps')
})

function makeOutlier(_: unknown, i: number) {
  return synthetic('ios', i + 1, i < 8 ? 60 : 16)
}

test('keeps the last twenty, resists outliers and never changes a zero limit', () => {
  const history = Array.from(
    {
      length: 25,
    },
    makeOutlier,
  )
  const fixed = {
    ...ref,
    batch: synthetic('ios', 26, 16),
  }
  const limits = {
    ...LIMITS,
    max: 0,
  }
  const { calibration } = analyze(fixed, history, limits)

  expect(calibration.count).toBe(20)
  expect(calibration.limits).toStrictEqual(limits)
})

test('candidate measurements never change calibration or trend history', () => {
  const one = evaluate([ref], repeats, [current])
  const two = evaluate([ref], repeats, [synthetic('ios', 7, 40)])

  expect(one.status).toBe('pass')
  expect(two.status).toBe('regression')
  expect(two.results[0]?.calibration).toStrictEqual(one.results[0]?.calibration)
  expect(two.results[0]?.points).toStrictEqual(one.results[0]?.points)
})

test('requires full device coverage without duplicate, extra or stale candidates', () => {
  for (const candidates of [
    [],
    [current, current],
    [current, android],
    [ref.batch],
  ]) {
    expect(evaluate([ref], [], candidates).status).toBe('inconclusive')
  }

  expect(evaluate([], [], []).status).toBe('inconclusive')
  expect(evaluate([ref], [current], [current]).status).toBe('inconclusive')
  const bad: Batch = {
    ...current,
    build: '',
  }

  expect(() => evaluate([ref], [], [bad])).toThrow(/build/)
})

test('pins explicitly, keeps history through replacement and refuses conflicting imports', () => {
  const temp = temporary()
  const { dir } = temp

  try {
    pin(dir, 'phone', ref.batch, false)
    expect(() => pin(dir, 'phone', current, false)).toThrow(/replace/)
    expect(() => pin(dir, 'another', current, false)).toThrow(/already/)
    expect(() => pin(dir, '../other', current, true)).toThrow(/lowercase/)
    pin(dir, 'phone', current, true)
    record(dir, current)
    const data = archive(dir)

    expect(data.history).toHaveLength(2)
    expect(data.refs[0]?.batch.started).toBe(current.started)
    expect(() => record(dir, synthetic('ios', 7, 23))).toThrow(/Conflicting/)
  } finally {
    temp.clean()
  }
})

function run(dir: string, ...args: string[]) {
  return spawnSync(
    process.execPath,
    ['examples/react-native/lab.mts', ...args],
    {
      encoding: 'utf8',
      env: {
        ...process.env,
        GITHUB_STEP_SUMMARY: join(dir, 'summary.md'),
      },
    },
  )
}

test('CLI checks the two-device fixture and writes actionable CI summaries', () => {
  const temp = temporary()
  const { dir } = temp
  const root = join(dir, 'nested', 'suite')

  try {
    expect(run(dir, 'demo', root).status).toBe(0)
    expect(run(dir, 'trend', root).status).toBe(0)
    expect(run(dir, 'check', root, join(root, 'current')).status).toBe(0)
    const slow = run(dir, 'check', root, join(root, 'slower'))

    expect(slow.status).toBe(1)
    expect(JSON.parse(slow.stdout)).toMatchObject({
      status: 'regression',
      results: [
        {
          name: 'android',
          comparison: {
            status: 'regression',
          },
        },
        {
          name: 'ios',
          comparison: {
            status: 'pass',
          },
        },
      ],
    })
    expect(readFileSync(join(dir, 'summary.md'), 'utf8')).toContain(
      '| android | regression | 6 | fps',
    )
    const file = join(root, 'current', 'ios.json')
    const data = loadReport(file)

    expect(run(dir, 'record', root, file).status).toBe(0)
    expect(run(dir, 'check', root, join(root, 'current')).status).toBe(2)
    expect(run(dir, 'pin', root, 'ios', file, '--replace').status).toBe(0)
    expect(archive(root).refs.find(r => r.name === 'ios')?.batch).toStrictEqual(
      data,
    )
    writeFileSync(file, '{}')
    expect(run(dir, 'check', root, join(root, 'current')).status).toBe(2)
  } finally {
    temp.clean()
  }
})

test('renders history as a standalone chart, escaping external device and build labels', () => {
  const item = {
    ...ref,
    batch: {
      ...ref.batch,
      device: '<script>',
      build: 'A&B',
    },
  }
  const html = charts([analyze(item, [])])

  expect(html).toContain('&lt;script&gt;')
  expect(html).not.toContain('<script>')
  expect(html).toContain('A&amp;B')
  expect(html).toContain('<svg')
  expect(html).not.toContain('NaN')
})
