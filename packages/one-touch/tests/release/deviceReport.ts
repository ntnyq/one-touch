import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { compareRuns, parse, readRuns, record } from './device.ts'

const platforms = ['ios', 'android'] as const
const scenarios = [
  'scroll',
  'background',
  'remount',
  'replacement',
  'game',
  'performance',
] as const
const files = ['baseline.jsonl', 'candidate.jsonl', 'review.json']

function validateSeries(text: string, platform: string, expected?: string) {
  const { samples, environment } = readRuns(text)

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

function compare(
  baseline: string,
  candidate: string,
  platform: string,
  build: string,
) {
  const before = validateSeries(baseline, platform)
  const after = validateSeries(candidate, platform, build)

  assert.equal(
    new Set([...before.samples, ...after.samples].map(row => row['startedAt']))
      .size,
    6,
    'Reused run',
  )
  const comparison = compareRuns(before, after)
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

function read(dir: string, file: string) {
  return readFileSync(join(dir, file), 'utf8')
}

export function collectInput(root: string, args: string[], build: string) {
  const [explicit, stage, file] =
    args.length === 2 ? [undefined, ...args] : args

  assert.ok(
    (args.length === 2 || args.length === 3)
      && stage !== undefined
      && file !== undefined,
    'Usage: pnpm run device:collect [ios|android] baseline|candidate file.jsonl|-',
  )
  const text = readFileSync(file === '-' ? 0 : file, 'utf8').trim()
  const platform = explicit ?? parse(text.split('\n')[0] ?? '')['platform']

  assert.ok(typeof platform === 'string', 'Expected a platform')
  collect(
    root,
    {
      platform,
      stage,
      text,
    },
    build,
  )

  return join(root, platform, `${stage}.jsonl`)
}

export function collect(
  root: string,
  { platform, stage, text }: { platform: string; stage: string; text: string },
  build: string,
) {
  assert.ok(
    platform === 'ios' || platform === 'android',
    'Expected ios or android',
  )
  assert.ok(
    stage === 'baseline' || stage === 'candidate',
    'Expected baseline or candidate',
  )
  validateSeries(text, platform, stage === 'candidate' ? build : undefined)
  const dir = join(root, platform)
  const other = stage === 'baseline' ? 'candidate.jsonl' : 'baseline.jsonl'
  const previous = existsSync(join(dir, other)) ? read(dir, other) : undefined
  const pair =
    previous === undefined
      ? undefined
      : compare(
          stage === 'baseline' ? text : previous,
          stage === 'candidate' ? text : previous,
          platform,
          build,
        )

  if (
    pair
    && existsSync(join(dir, 'review.json'))
    && !existsSync(join(dir, `${stage}.jsonl`))
  ) {
    throw new Error('Archive the previous review before importing new samples')
  }

  mkdirSync(dir, {
    recursive: true,
  })
  writeFileSync(join(dir, `${stage}.jsonl`), `${text.trim()}\n`, {
    flag: 'wx',
  })

  if (pair) {
    const review = {
      sampleId: pair.sampleId,
      reviewer: '',
      date: '',
      renderer: '',
      refreshHz: 0,
      scenarios: Object.fromEntries(
        scenarios.map(name => [
          name,
          {
            status: 'pending',
            observation: '',
            evidence: '',
          },
        ]),
      ),
    }

    writeFileSync(
      join(dir, 'review.json'),
      `${JSON.stringify(review, null, 2)}\n`,
      {
        flag: 'wx',
      },
    )
  }
}

function reviewCases(review: Record<string, unknown>, sampleId: string) {
  assert.equal(review['sampleId'], sampleId, 'Review does not match samples')
  const cases = review['scenarios']

  record(cases)
  const pending: string[] = []
  const failed: string[] = []

  for (const name of scenarios) {
    const item: unknown = cases[name]

    record(item)

    if (item['status'] === 'pending') {
      pending.push(name)
    } else if (item['status'] === 'fail') {
      failed.push(name)
    } else {
      assert.equal(item['status'], 'pass', name)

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
      status: 'fail',
      reason: failed.join(', '),
    }
  }

  if (pending.length > 0) {
    return {
      status: 'pending',
      reason: pending.join(', '),
    }
  }

  for (const key of ['reviewer', 'renderer']) {
    const value = review[key]

    assert.ok(typeof value === 'string' && value.trim().length > 0, key)
  }

  const hz = review['refreshHz']

  assert.ok(
    typeof hz === 'number' && Number.isFinite(hz) && hz > 0,
    'refreshHz',
  )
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
    status: 'pass',
    reason: 'All scenarios reviewed',
  }
}

function inspect(root: string, platform: string, build: string) {
  const dir = join(root, platform)
  const missing = files.filter(file => !existsSync(join(dir, file)))
  let comparison: ReturnType<typeof compare> | undefined

  try {
    if (
      missing.includes('baseline.jsonl')
      || missing.includes('candidate.jsonl')
    ) {
      return {
        platform,
        status: 'pending',
        reason: `Missing ${missing.join(', ')}`,
      }
    }

    comparison = compare(
      read(dir, 'baseline.jsonl'),
      read(dir, 'candidate.jsonl'),
      platform,
      build,
    )

    if (missing.length > 0) {
      return {
        platform,
        comparison,
        status: 'pending',
        reason: 'Missing review.json',
      }
    }

    const review = parse(read(dir, 'review.json'))

    return {
      platform,
      comparison,
      review,
      ...reviewCases(review, comparison.sampleId),
    }
  } catch (error) {
    return {
      platform,
      comparison,
      status: 'fail',
      reason: error instanceof Error ? error.message : 'Invalid device record',
    }
  }
}

export function generateReport(root: string, build: string) {
  const devices = platforms.map(platform => inspect(root, platform, build))

  if (
    devices.every(row => row.comparison)
    && new Set(devices.map(row => row.comparison?.baseline)).size > 1
  ) {
    for (const device of devices) {
      device.status = 'fail'
      device.reason = 'Baseline builds differ between platforms'
    }
  }

  const hasPassed = devices.every(device => device.status === 'pass')
  const lines = ['# WeChat device checks', '', `Candidate \`${build}\``, '']

  for (const device of devices) {
    lines.push(
      `## ${device.platform} · ${device.status}`,
      '',
      device.reason.split('\n')[0]?.replaceAll(/[<>]/g, '') ?? '',
      '',
    )

    if ('review' in device) {
      const cases = device.review['scenarios']

      record(cases)
      lines.push(
        `Review file \`verification/wechat/${device.platform}/review.json\``,
        '',
        '| Scenario | Status |',
        '| --- | --- |',
      )

      for (const name of scenarios) {
        const item: unknown = cases[name]

        record(item)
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
