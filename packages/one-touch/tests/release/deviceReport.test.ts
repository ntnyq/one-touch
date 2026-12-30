import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { parse, record } from './device.ts'
import { collect, collectInput, generateReport } from './deviceReport.ts'

const build = 'b'.repeat(64)
let root: string

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'one-touch-devices-'))
})
afterEach(() =>
  rmSync(root, {
    recursive: true,
    force: true,
  }),
)

function series(platform: string, stage: string, patch: object = {}) {
  const isCandidate = stage === 'candidate'
  const text = [0, 1, 2]
    .map(index =>
      JSON.stringify({
        platform,
        system: 'fixture',
        model: 'fixture',
        version: 'test',
        SDKVersion: 'test',
        pixelRatio: 3,
        build: isCandidate ? build : 'a'.repeat(64),
        startedAt: 1700000000000 + (isCandidate ? 100000 : 0) + index * 12000,
        start: 1,
        end: 1,
        move: 500,
        scrollTop: 0,
        maxScroll: 0,
        hide: 0,
        cancel: 0,
        hold: 0,
        tap: 0,
        surface: 'locked',
        distanceX: 2000,
        elapsedMs: 10000,
        feedMs: 21,
        updates: 500,
        updatesPerSecond: 50,
        completed: 500,
        callbackP95Ms: isCandidate ? 14 : 16,
        ...patch,
      }),
    )
    .join('\n')

  return {
    platform,
    stage,
    text,
  }
}

function pair(platform: string) {
  collect(root, series(platform, 'baseline'), build)
  collect(root, series(platform, 'candidate'), build)
}

function sign(platform: string, status = 'pass') {
  const path = join(root, platform, 'review.json')
  const parsed = parse(readFileSync(path, 'utf8'))
  const cases = parsed['scenarios']

  record(cases)

  for (const key of Object.keys(cases)) {
    cases[key] = {
      status: key === 'scroll' ? status : 'pass',
      evidence: 'test-artifact',
      observation: 'test observation',
    }
  }

  writeFileSync(
    path,
    JSON.stringify({
      ...parsed,
      reviewer: 'test',
      renderer: 'webview',
      date: '2024-01-01',
      refreshHz: 60,
      scenarios: cases,
    }),
  )
}

it('requires both reviews and reports median deltas', () => {
  expect(generateReport(root, build).hasPassed).toBe(false)
  pair('ios')
  sign('ios')
  pair('android')
  expect(
    generateReport(root, build).devices.map(row => row.status),
  ).toStrictEqual(['pass', 'pending'])
  sign('android')
  const report = generateReport(root, build)

  expect(report.hasPassed).toBe(true)
  expect(report.markdown).toContain('| callbackP95Ms | 16 | 14 | -2 |')
  expect(generateReport(root, 'c'.repeat(64)).hasPassed).toBe(false)
})
it('reports failed scenarios and malformed records independently', () => {
  pair('android')
  pair('ios')
  sign('ios', 'fail')
  writeFileSync(join(root, 'android', 'review.json'), '{')
  const report = generateReport(root, build)

  expect(report.devices.map(row => row.status)).toStrictEqual(['fail', 'fail'])
  expect(report.markdown).toContain('scroll')
})
it('preserves previously collected runs and invalidates stale reviews', () => {
  pair('ios')
  sign('ios')
  expect(() => collect(root, series('ios', 'candidate'), build)).toThrow(
    /EEXIST/,
  )
  writeFileSync(
    join(root, 'ios', 'candidate.jsonl'),
    series('ios', 'candidate', {
      feedMs: 20,
    }).text,
  )
  expect(generateReport(root, build).markdown).toContain(
    'Review does not match samples',
  )
})
it.each([
  {
    surface: 'free',
  },
  {
    distanceX: 0,
  },
  {
    startedAt: 1700000000000,
  },
  {
    updatesPerSecond: 99,
  },
  {
    build: 'old',
  },
  {
    move: 1.5,
  },
])('rejects invalid device input %o', patch => {
  expect(() =>
    collect(root, series('android', 'candidate', patch), build),
  ).toThrow(/\S/)
})

it('requires evidence for a pass', () => {
  pair('android')
  sign('android')
  const file = join(root, 'android', 'review.json')

  writeFileSync(file, readFileSync(file, 'utf8').replace('test-artifact', ''))
  expect(generateReport(root, build).markdown).toContain(
    'scroll requires evidence',
  )
})

it('requires the same baseline on both platforms in either import order', () => {
  pair('ios')
  collect(root, series('android', 'candidate'), build)
  collect(
    root,
    series('android', 'baseline', {
      build: 'd'.repeat(64),
    }),
    build,
  )
  expect(generateReport(root, build).markdown).toContain(
    'Baseline builds differ',
  )
})

it.each(['ios', 'android'])(
  'infers %s from exported JSONL and lists pending checks',
  platform => {
    const path = join(root, 'input.jsonl')

    writeFileSync(
      path,
      series(platform, 'baseline').text.replaceAll('\n', '\r\n'),
    )
    expect(collectInput(root, ['baseline', path], build)).toBe(
      join(root, platform, 'baseline.jsonl'),
    )
    writeFileSync(path, series(platform, 'candidate').text)
    collectInput(root, [platform, 'candidate', path], build)
    const { markdown } = generateReport(root, build)

    expect(markdown).toContain('| performance | pending |')
    expect(markdown).toContain(`verification/wechat/${platform}/review.json`)
  },
)
it('rejects a conflicting explicit platform', () => {
  const path = join(root, 'input.jsonl')

  writeFileSync(path, series('android', 'candidate').text)
  expect(() => collectInput(root, ['ios', 'candidate', path], build)).toThrow(
    /Unexpected platform/,
  )
})

it('accepts clipboard input through stdin and refreshes both reports', () => {
  const script = fileURLToPath(new URL('./deviceCli.ts', import.meta.url))
  const input = series('ios', 'baseline').text

  execFileSync(process.execPath, [script, 'collect', 'baseline', '-'], {
    cwd: root,
    input,
  })
  expect(
    readFileSync(
      join(root, 'verification/wechat/ios/baseline.jsonl'),
      'utf8',
    ).trim(),
  ).toBe(input)
  expect(
    readFileSync(join(root, '.artifacts/wechat/report.md'), 'utf8'),
  ).toContain('Missing candidate.jsonl, review.json')
  expect(
    parse(readFileSync(join(root, '.artifacts/wechat/report.json'), 'utf8'))[
      'hasPassed'
    ],
  ).toBe(false)
})
