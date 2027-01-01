import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { assertRecord, readJsonRecord } from '../../../../../scripts/json.ts'
import { DEVICE_PLATFORM } from './constants.ts'
import {
  compareRunMetrics,
  parseDeviceSample,
  parseDeviceRuns,
} from './device.ts'
import {
  compareReplay,
  REPLAY_CAPTURES,
  REPLAY_EVIDENCE,
  REPLAY_FILE,
} from './replay.ts'

/**
 * Sample sets compared for a release.
 */
const DEVICE_STAGE = {
  /**
   * Reference build.
   */
  baseline: 'baseline',
  /**
   * Build under review.
   */
  candidate: 'candidate',
} as const

/**
 * Review outcomes stored in the device report.
 */
const CHECK_STATUS = {
  /**
   * Awaiting samples or review.
   */
  pending: 'pending',
  /**
   * All required checks passed.
   */
  pass: 'pass',
  /**
   * A check failed or the record is invalid.
   */
  fail: 'fail',
} as const

/**
 * Files expected in each platform directory.
 */
const REPORT_FILES = {
  /**
   * Reference measurements.
   */
  baseline: 'baseline.jsonl',
  /**
   * Measurements from the build under review.
   */
  candidate: 'candidate.jsonl',
  /**
   * Review tied to the sample pair.
   */
  review: 'review.json',
} as const

/**
 * Scenarios required for each device review.
 */
const REVIEW_SCENARIOS = [
  'scroll',
  'background',
  'remount',
  'replacement',
  'game',
  'performance',
] as const

function validateSampleSeries(
  text: string,
  platform: string,
  expected?: string,
) {
  const { samples, environment } = parseDeviceRuns(text)

  assert.equal(environment['platform'], platform, 'Unexpected platform')
  const build: unknown = samples[0]?.['build']

  assert.ok(
    typeof build === 'string' && /^[a-f0-9]{64}$/.test(build),
    'Missing build ID',
  )

  if (expected !== undefined) {
    assert.equal(build, expected, 'Candidate build is stale')
  }

  let end = 0

  for (const row of samples) {
    assert.equal(row['build'], build, 'Mixed builds')
    assert.equal(row['surface'], 'locked', 'Use area B')
    assert.equal(row['scrollTop'], 0, 'Return to top before sampling')
    const distance = row['distanceX']

    assert.ok(
      typeof distance === 'number' && Number.isFinite(distance) && distance > 0,
      'Missing horizontal movement',
    )
    const time = row['startedAt']

    assert.ok(
      typeof time === 'number'
        && Number.isSafeInteger(time)
        && time > 0
        && time >= end
        && time <= Date.now(),
      'Repeated, overlapping or invalid sample time',
    )
    end = time + Number(row['elapsedMs'])
  }

  return {
    build,
    environment,
    samples,
  }
}

function compareSampleSeries(
  baseline: string,
  candidate: string,
  platform: string,
  build: string,
) {
  const before = validateSampleSeries(baseline, platform)
  const after = validateSampleSeries(candidate, platform, build)

  assert.equal(
    new Set([...before.samples, ...after.samples].map(row => row['startedAt']))
      .size,
    6,
    'Reused run',
  )
  const comparison = compareRunMetrics(before, after)
  const sampleId = createHash('sha256')
    .update(JSON.stringify([before.samples, after.samples]))
    .digest('hex')

  return {
    ...comparison,
    sampleId,
    baseline: before.build,
    candidate: after.build,
  }
}

function readSampleLog(dir: string, file: string) {
  return readFileSync(join(dir, file), 'utf8')
}

export function collectSamplesFromCli(
  root: string,
  args: string[],
  build: string,
) {
  const [explicit, stage, file] =
    args.length === 2 ? [undefined, ...args] : args

  assert.ok(
    (args.length === 2 || args.length === 3)
      && stage !== undefined
      && file !== undefined,
    'Usage: pnpm run device:collect [ios|android] baseline|candidate file.jsonl|- or replay replay.json',
  )

  if (stage === 'replay') {
    return collectReplay(root, file, explicit, build)
  }

  const text = readFileSync(file === '-' ? 0 : file, 'utf8').trim()
  const platform =
    explicit ?? parseDeviceSample(text.split('\n')[0] ?? '')['platform']

  assert.ok(typeof platform === 'string', 'Expected a platform')

  collectDeviceSamples(
    root,
    {
      platform,
      stage,
      text,
    },
    build,
  )

  return join(
    root,
    platform,
    stage === DEVICE_STAGE.baseline
      ? REPORT_FILES.baseline
      : REPORT_FILES.candidate,
  )
}

export function collectDeviceSamples(
  root: string,
  { platform, stage, text }: { platform: string; stage: string; text: string },
  build: string,
) {
  assert.ok(
    platform === DEVICE_PLATFORM.ios || platform === DEVICE_PLATFORM.android,
    'Expected ios or android',
  )
  assert.ok(
    stage === DEVICE_STAGE.baseline || stage === DEVICE_STAGE.candidate,
    'Expected baseline or candidate',
  )
  validateSampleSeries(
    text,
    platform,
    stage === DEVICE_STAGE.candidate ? build : undefined,
  )
  const dir = join(root, platform)

  assert.ok(
    !existsSync(join(dir, REPLAY_FILE)),
    'Archive the existing replay first',
  )
  const other =
    stage === DEVICE_STAGE.baseline
      ? REPORT_FILES.candidate
      : REPORT_FILES.baseline
  const previous = existsSync(join(dir, other))
    ? readSampleLog(dir, other)
    : undefined
  const pair =
    previous === undefined
      ? undefined
      : compareSampleSeries(
          stage === DEVICE_STAGE.baseline ? text : previous,
          stage === DEVICE_STAGE.candidate ? text : previous,
          platform,
          build,
        )

  if (
    pair
    && existsSync(join(dir, REPORT_FILES.review))
    && !existsSync(join(dir, REPORT_FILES[stage]))
  ) {
    throw new Error('Archive the previous review before importing new samples')
  }

  mkdirSync(dir, {
    recursive: true,
  })
  writeFileSync(join(dir, REPORT_FILES[stage]), `${text.trim()}\n`, {
    flag: 'wx',
  })

  if (pair) {
    writeReview(dir, pair.sampleId, 'manual')
  }
}

/**
 * Create an unsigned review without overwriting prior decisions.
 * @param dir - Platform directory.
 * @param sampleId - Identity of all inputs covered by this review.
 * @param mode - Physical input or programmatic device replay.
 */
function writeReview(dir: string, sampleId: string, mode: 'manual' | 'replay') {
  const review = {
    sampleId,
    mode,
    reviewer: '',
    date: '',
    renderer: '',
    ...(mode === 'replay'
      ? {
          targetHz: 60,
        }
      : {
          refreshHz: 0,
        }),
    scenarios: Object.fromEntries(
      REVIEW_SCENARIOS.map(name => [
        name,
        {
          status: CHECK_STATUS.pending,
          observation: '',
          evidence: mode === 'replay' ? REPLAY_EVIDENCE[name] : '',
        },
      ]),
    ),
  }

  writeFileSync(
    join(dir, REPORT_FILES.review),
    `${JSON.stringify(review, null, 2)}\n`,
    {
      flag: 'wx',
    },
  )
}

/**
 * Validate the entire replay before writing any archive files.
 * @param root - Verification directory.
 * @param file - Path to replay.json and sibling captures.
 * @param explicit - Optional platform specified by the operator.
 * @param build - Expected source fingerprint.
 * @returns Archived replay path.
 */
function collectReplay(
  root: string,
  file: string,
  explicit: string | undefined,
  build: string,
) {
  const source = dirname(file)

  assert.equal(join(source, REPLAY_FILE), join(file), 'Expected replay.json')
  const environment = readJsonRecord(file)['environment']

  assertRecord(environment)
  const platform = explicit ?? environment['platform']

  assert.ok(
    platform === DEVICE_PLATFORM.ios || platform === DEVICE_PLATFORM.android,
  )
  const dir = join(root, platform)
  const comparison = compareReplay(source, platform, build)
  const files = [REPLAY_FILE, ...REPLAY_CAPTURES]

  for (const name of [...files, ...Object.values(REPORT_FILES)]) {
    assert.ok(
      !existsSync(join(dir, name)),
      'Archive existing device files first',
    )
  }

  mkdirSync(dir, {
    recursive: true,
  })

  for (const name of files) {
    writeFileSync(join(dir, name), readFileSync(join(source, name)), {
      flag: 'wx',
    })
  }

  writeReview(dir, comparison.sampleId, 'replay')

  return join(dir, REPLAY_FILE)
}

export function getReviewScenarios(review: Record<string, unknown>) {
  const cases = review['scenarios']

  assertRecord(cases, 'Expected a device sample')

  return cases
}

function evaluateReviewScenarios(
  review: Record<string, unknown>,
  sampleId: string,
) {
  assert.equal(review['sampleId'], sampleId, 'Review does not match samples')
  const cases = getReviewScenarios(review)
  const pending: string[] = []
  const failed: string[] = []

  for (const name of REVIEW_SCENARIOS) {
    const item: unknown = cases[name]

    assertRecord(item, 'Expected a device sample')

    if (item['status'] === CHECK_STATUS.pending) {
      pending.push(name)
    } else if (item['status'] === CHECK_STATUS.fail) {
      failed.push(name)
    } else {
      assert.equal(item['status'], CHECK_STATUS.pass, name)

      if (review['mode'] === 'replay') {
        assert.equal(item['evidence'], REPLAY_EVIDENCE[name], name)
      }

      for (const field of ['observation', 'evidence']) {
        const value: unknown = item[field]

        assert.ok(
          typeof value === 'string' && value.trim().length > 0,
          `${name} requires ${field}`,
        )
      }
    }
  }

  if (failed.length > 0) {
    return {
      status: CHECK_STATUS.fail,
      reason: failed.join(', '),
    }
  }

  if (pending.length > 0) {
    return {
      status: CHECK_STATUS.pending,
      reason: pending.join(', '),
    }
  }

  for (const key of ['reviewer', 'renderer']) {
    const value = review[key]

    assert.ok(typeof value === 'string' && value.trim().length > 0, key)
  }

  const field = review['mode'] === 'replay' ? 'targetHz' : 'refreshHz'
  const hz = review[field]

  assert.ok(typeof hz === 'number' && Number.isFinite(hz) && hz > 0, field)

  if (field === 'targetHz') {
    assert.equal(hz, 60, 'Expected 60 Hz replay')
  }

  const date = review['date']

  assert.ok(
    typeof date === 'string'
      && /^\d{4}-\d{2}-\d{2}$/.test(date)
      && Number.isFinite(Date.parse(date))
      && new Date(date).toISOString().startsWith(date)
      && date <= new Date().toISOString().slice(0, 10),
    'Invalid review date',
  )

  return {
    status: CHECK_STATUS.pass,
    reason: 'All scenarios reviewed',
  }
}

function inspectDeviceResults(root: string, platform: string, build: string) {
  const dir = join(root, platform)
  const replay = existsSync(join(dir, REPLAY_FILE))
  const manual = [REPORT_FILES.baseline, REPORT_FILES.candidate]
  const missing = manual.filter(file => !existsSync(join(dir, file)))
  const hasReview = existsSync(join(dir, REPORT_FILES.review))
  let comparison: ReturnType<typeof compareSampleSeries> | undefined

  try {
    if (replay) {
      assert.equal(
        missing.length,
        manual.length,
        'Mixed manual and replay inputs',
      )
      comparison = compareReplay(dir, platform, build)
    } else if (missing.length) {
      return {
        platform,
        status: CHECK_STATUS.pending,
        reason: `Missing ${[...missing, ...(hasReview ? [] : [REPORT_FILES.review])].join(', ')} or replay.json with captures and review`,
      }
    } else {
      comparison = compareSampleSeries(
        readSampleLog(dir, REPORT_FILES.baseline),
        readSampleLog(dir, REPORT_FILES.candidate),
        platform,
        build,
      )
    }

    if (!hasReview) {
      return {
        platform,
        comparison,
        status: CHECK_STATUS.pending,
        reason: `Missing ${REPORT_FILES.review}`,
      }
    }

    const review = readJsonRecord(
      join(dir, REPORT_FILES.review),
      'Expected a device sample',
    )

    assert.equal(
      review['mode'] ?? 'manual',
      replay ? 'replay' : 'manual',
      'Unexpected input mode',
    )

    return {
      platform,
      comparison,
      review,
      ...evaluateReviewScenarios(review, comparison.sampleId),
    }
  } catch (error) {
    return {
      platform,
      comparison,
      status: CHECK_STATUS.fail,
      reason: error instanceof Error ? error.message : 'Invalid device record',
    }
  }
}

export function generateDeviceReport(root: string, build: string) {
  const devices = Object.values(DEVICE_PLATFORM).map(platform =>
    inspectDeviceResults(root, platform, build),
  )

  if (
    devices.every(row => row.comparison)
    && new Set(devices.map(row => row.comparison?.baseline)).size > 1
  ) {
    for (const device of devices) {
      device.status = CHECK_STATUS.fail
      device.reason = 'Baseline builds differ between platforms'
    }
  }

  const hasPassed = devices.every(device => device.status === CHECK_STATUS.pass)
  const lines = ['# WeChat device checks', '', `Candidate \`${build}\``, '']

  for (const device of devices) {
    lines.push(
      `## ${device.platform} · ${device.status}`,
      '',
      device.reason.split('\n')[0]?.replaceAll(/[<>]/g, '') ?? '',
      '',
    )

    if ('review' in device) {
      const cases = getReviewScenarios(device.review)

      lines.push(
        device.review['mode'] === 'replay'
          ? 'Physical device · automated replay · 6 runs per build'
          : 'Physical device · manual input · 3 runs per build',
        '',
        `Review file \`verification/wechat/${device.platform}/${REPORT_FILES.review}\``,
        '',
        '| Scenario | Status |',
        '| --- | --- |',
      )

      for (const name of REVIEW_SCENARIOS) {
        const item: unknown = cases[name]

        assertRecord(item, 'Expected a device sample')
        lines.push(`| ${name} | ${String(item['status'])} |`)
      }

      lines.push('')
    }

    if (device.comparison) {
      lines.push(
        `Baseline \`${device.comparison.baseline}\``,
        '',
        `Environment \`${Object.values(device.comparison.environment)
          .join(' / ')
          .replaceAll(/[`\r\n<>]/g, '')}\``,
        '',
        '| Metric | Baseline | Candidate | Delta |',
        '| --- | ---: | ---: | ---: |',
      )

      for (const row of device.comparison.results) {
        lines.push(
          `| ${row.metric} | ${row.baseline} | ${row.candidate} | ${row.delta} |`,
        )
      }

      lines.push('')
    }
  }

  return {
    hasPassed,
    devices,
    build,
    markdown: lines.join('\n'),
  }
}
