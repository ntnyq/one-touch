import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { assert, beforeEach, expect, it } from 'vitest'
import { assertRecord, readJsonRecord } from '../../../../../scripts/json.ts'
import { createTemporaryDirectory } from '../../../../../tests/shared/temporaryDirectory.ts'
import { REPLAY_CAPTURES } from './replay.ts'
import {
  collectSamplesFromCli,
  generateDeviceReport,
  getReviewScenarios,
} from './report.ts'
import { createDeviceSample } from './sample.ts'

const build = 'b'.repeat(64)
let root: string

beforeEach(() => {
  const directory = createTemporaryDirectory('one-touch-replay-')

  root = directory.path

  return directory.cleanup
})

function createReplay(platform = 'ios') {
  const scroll = {
    move: 30,
    completed: 29,
    distanceX: 120,
    tap: 0,
    hold: 0,
    maxScroll: 0,
    scrollTop: 0,
    updates: 29,
    topDelta: 0,
  }
  const { model, system, version, SDKVersion, pixelRatio } =
    createDeviceSample()

  return {
    host: 'physical',
    input: 'replay',
    baseline: 'a'.repeat(64),
    candidate: build,
    environment: {
      platform,
      model,
      system,
      version,
      SDKVersion,
      pixelRatio,
    },
    checks: {
      surface: 'locked',
      move: 600,
      start: 1,
      end: 1,
      cancel: 0,
      hold: 0,
      hide: 0,
      tap: 0,
      maxScroll: 0,
      updates: 598,
    },
    rounds: ['BCCBBC', 'CBBCCB'].map((order, batch) =>
      order.split('').map((stage, index) => ({
        stage,
        elapsedMs: 10000,
        feedMs: batch * 100 + index + 1,
        completed: 598,
        updatesPerSecond: 60,
        callbackP95Ms: 3,
        distanceX: 2000,
      })),
    ),
    scroll: {
      free: scroll,
      locked: scroll,
    },
    background: {
      pressMs: 1000,
      awayMs: 4000,
      hides: 1,
      beforeTap: 0,
      afterTap: 1,
      holds: 0,
    },
    gestures: {
      passed: 9,
      removals: 3,
      taps: 6,
      holds: 1,
      hides: 2,
      scales: [
        [1.2, 1.2, 1.44],
        [1.2, 1.2, 1.44],
      ],
    },
    game: {
      hides: 1,
      shows: 1,
      holds: 0,
      resumeTaps: 1,
      cycles: 3,
      stale: 0,
      remaining: 0,
      fps: 60,
      framesOver25Ms: 1,
      panCallbacks: 600,
    },
  }
}

function collect(data = createReplay()) {
  const source = join(root, 'input')
  const file = join(source, 'replay.json')

  mkdirSync(source, {
    recursive: true,
  })
  writeFileSync(file, JSON.stringify(data))

  for (const [index, name] of REPLAY_CAPTURES.entries()) {
    writeFileSync(
      join(source, name),
      Buffer.from(`89504e470d0a1a0a0${index}`, 'hex'),
    )
  }

  return collectSamplesFromCli(root, ['replay', file], build)
}

function approve(platform = 'ios') {
  const path = join(root, platform, 'review.json')
  const review = readJsonRecord(path)
  const scenarios = getReviewScenarios(review)

  for (const key of Object.keys(scenarios)) {
    const scenario = scenarios[key]

    assertRecord(scenario)
    scenarios[key] = {
      ...scenario,
      status: 'pass',
      observation: 'observed',
    }
  }

  writeFileSync(
    path,
    JSON.stringify({
      ...review,
      date: '2024-01-01',
      renderer: 'webview',
      reviewer: 'test',
    }),
  )
}

it('requires a review of both devices and takes the middle pair of all six times', () => {
  collect()
  expect(generateDeviceReport(root, build).devices[0]?.status).toBe('pending')
  approve()
  const report = generateDeviceReport(root, build)

  expect(report.hasPassed).toBe(false)
  expect(report.markdown).toContain('automated replay')
  expect(report.markdown).toContain('| feedMs | 53.5 | 53.5 | 0 |')
  expect(() => collect()).toThrow(/Archive existing/)
  collect(createReplay('android'))
  approve('android')
  expect(generateDeviceReport(root, build).hasPassed).toBe(true)
  expect(generateDeviceReport(root, 'f'.repeat(64)).hasPassed).toBe(false)
})

it('binds the review to the captures and rejects mixed input', () => {
  collect()
  approve()
  const dir = join(root, 'ios')
  const path = join(dir, 'scroll.png')

  writeFileSync(
    path,
    Buffer.concat([readFileSync(path), Buffer.from('change')]),
  )
  expect(generateDeviceReport(root, build).markdown).toContain(
    'Review does not match',
  )
  copyFileSync(join(dir, 'game.png'), path)
  expect(generateDeviceReport(root, build).markdown).toContain(
    'Reused replay evidence',
  )
  writeFileSync(join(dir, 'baseline.jsonl'), '')
  expect(generateDeviceReport(root, build).markdown).toContain(
    'Mixed manual and replay',
  )
})

it('rejects an invalid measurement even before review', () => {
  const data = createReplay()

  data.rounds[1]?.pop()
  expect(() => collect(data)).toThrow(/\S/)
  const missingCallback = createReplay()
  const first = missingCallback.rounds[0]?.[0]

  assert(first)
  first.completed = 597
  expect(() => collect(missingCallback)).toThrow(/\S/)
})

it.each([
  'host',
  'game',
  'scroll',
  'background',
  'gestures',
  'candidate',
  'baseline',
])('rejects invalid %s evidence', key => {
  expect(() =>
    collect({
      ...createReplay(),
      [key]: 'invalid',
    }),
  ).toThrow(/\S/)
})
