import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeEach, expect, it } from 'vitest'
import { readJsonRecord } from '../../../../../scripts/json.ts'
import { createTemporaryDirectory } from '../../../../../tests/shared/temporaryDirectory.ts'
import {
  collectDeviceSamples,
  collectSamplesFromCli,
  generateDeviceReport,
  getReviewScenarios,
} from './report.ts'
import { createDeviceSample } from './sample.ts'

const build = 'b'.repeat(64)
let root: string

beforeEach(() => {
  const directory = createTemporaryDirectory('one-touch-devices-')

  root = directory.path

  return directory.cleanup
})

function createSampleSeries(
  platform: string,
  stage: string,
  patch: object = {},
) {
  const isCandidate = stage === 'candidate'
  const text = [0, 1, 2]
    .map(index =>
      JSON.stringify(
        createDeviceSample({
          platform,
          system: 'fixture',
          model: 'fixture',
          build: isCandidate ? build : 'a'.repeat(64),
          startedAt: 1700000000000 + (isCandidate ? 100000 : 0) + index * 12000,
          scrollTop: 0,
          surface: 'locked',
          distanceX: 2000,
          feedMs: 21,
          callbackP95Ms: isCandidate ? 14 : 16,
          ...patch,
        }),
      ),
    )
    .join('\n')

  return {
    platform,
    stage,
    text,
  }
}

function collectBaselineAndCandidate(platform: string) {
  collectDeviceSamples(root, createSampleSeries(platform, 'baseline'), build)
  collectDeviceSamples(root, createSampleSeries(platform, 'candidate'), build)
}

function writeDeviceReview(platform: string, status = 'pass') {
  const path = join(root, platform, 'review.json')
  const parsed = readJsonRecord(path, 'Expected a device sample')
  const cases = getReviewScenarios(parsed)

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
  expect(generateDeviceReport(root, build).hasPassed).toBe(false)
  collectBaselineAndCandidate('ios')
  writeDeviceReview('ios')
  collectBaselineAndCandidate('android')
  expect(
    generateDeviceReport(root, build).devices.map(row => row.status),
  ).toStrictEqual(['pass', 'pending'])
  writeDeviceReview('android')
  const report = generateDeviceReport(root, build)

  expect(report.hasPassed).toBe(true)
  expect(report.markdown).toContain('| callbackP95Ms | 16 | 14 | -2 |')
  expect(generateDeviceReport(root, 'c'.repeat(64)).hasPassed).toBe(false)
})
it('reports failed scenarios and malformed records independently', () => {
  collectBaselineAndCandidate('android')
  collectBaselineAndCandidate('ios')
  writeDeviceReview('ios', 'fail')
  writeFileSync(join(root, 'android', 'review.json'), '{')
  const report = generateDeviceReport(root, build)

  expect(report.devices.map(row => row.status)).toStrictEqual(['fail', 'fail'])
  expect(report.markdown).toContain('scroll')
})
it('preserves previously collected runs and invalidates stale reviews', () => {
  collectBaselineAndCandidate('ios')
  writeDeviceReview('ios')
  expect(() =>
    collectDeviceSamples(root, createSampleSeries('ios', 'candidate'), build),
  ).toThrow(/EEXIST/)
  writeFileSync(
    join(root, 'ios', 'candidate.jsonl'),
    createSampleSeries('ios', 'candidate', {
      feedMs: 20,
    }).text,
  )
  expect(generateDeviceReport(root, build).markdown).toContain(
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
    collectDeviceSamples(
      root,
      createSampleSeries('android', 'candidate', patch),
      build,
    ),
  ).toThrow(/\S/)
})

it('requires evidence for a pass', () => {
  collectBaselineAndCandidate('android')
  writeDeviceReview('android')
  const file = join(root, 'android', 'review.json')

  writeFileSync(file, readFileSync(file, 'utf8').replace('test-artifact', ''))
  expect(generateDeviceReport(root, build).markdown).toContain(
    'scroll requires evidence',
  )
})

it('requires the same baseline on both platforms in either import order', () => {
  collectBaselineAndCandidate('ios')
  collectDeviceSamples(root, createSampleSeries('android', 'candidate'), build)
  collectDeviceSamples(
    root,
    createSampleSeries('android', 'baseline', {
      build: 'd'.repeat(64),
    }),
    build,
  )
  expect(generateDeviceReport(root, build).markdown).toContain(
    'Baseline builds differ',
  )
})

it.each(['ios', 'android'])(
  'infers %s from exported JSONL and lists pending checks',
  platform => {
    const path = join(root, 'input.jsonl')

    writeFileSync(
      path,
      createSampleSeries(platform, 'baseline').text.replaceAll('\n', '\r\n'),
    )
    expect(collectSamplesFromCli(root, ['baseline', path], build)).toBe(
      join(root, platform, 'baseline.jsonl'),
    )
    writeFileSync(path, createSampleSeries(platform, 'candidate').text)
    collectSamplesFromCli(root, [platform, 'candidate', path], build)
    const { markdown } = generateDeviceReport(root, build)

    expect(markdown).toContain('| performance | pending |')
    expect(markdown).toContain(`verification/wechat/${platform}/review.json`)
  },
)
it('rejects a conflicting explicit platform', () => {
  const path = join(root, 'input.jsonl')

  writeFileSync(path, createSampleSeries('android', 'candidate').text)
  expect(() =>
    collectSamplesFromCli(root, ['ios', 'candidate', path], build),
  ).toThrow(/Unexpected platform/)
})

it('accepts clipboard input through stdin and refreshes both reports', () => {
  const script = fileURLToPath(new URL('./cli.ts', import.meta.url))
  const input = createSampleSeries('ios', 'baseline').text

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
    readJsonRecord(
      join(root, '.artifacts/wechat/report.json'),
      'Expected a device sample',
    )['hasPassed'],
  ).toBe(false)
})
