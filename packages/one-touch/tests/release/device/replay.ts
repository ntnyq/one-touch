import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { assertRecord, readJsonRecord } from '../../../../../scripts/json.ts'
import { compareRunMetrics, parseDeviceRuns } from './device.ts'

/**
 * Archive inputs are local files with fixed names, never paths from JSON.
 */
export const REPLAY_FILE = 'replay.json'

/**
 * Screens captured on the device after each completed test.
 */
export const REPLAY_CAPTURES = [
  'forward.png',
  'reverse.png',
  'scroll.png',
  'background.png',
  'gestures.png',
  'game.png',
] as const

/**
 * Screens that substantiate each automated decision.
 */
export const REPLAY_EVIDENCE = {
  scroll: 'scroll.png',
  background: 'background.png',
  remount: 'gestures.png',
  replacement: 'gestures.png',
  game: 'game.png',
  performance: 'forward.png, reverse.png',
} as const

/**
 * Repeat each order in reverse to balance the position of both builds.
 */
const ORDERS = ['BCCBBC', 'CBBCCB'] as const

/**
 * Check the actual device observations independently of the review verdict.
 * @param record - Results of the fixed touch replay.
 */
function checkScenarios(record: Record<string, unknown>) {
  const background = record['background']
  const game = record['game']

  assertRecord(background)
  assertRecord(game)
  assert.partialDeepStrictEqual(record, {
    host: 'physical',
    input: 'replay',
    background: {
      hides: 1,
      holds: 0,
      beforeTap: 0,
      afterTap: 1,
    },
    gestures: {
      passed: 9,
      removals: 3,
      taps: 6,
      holds: 1,
      hides: 2,
    },
    game: {
      hides: 1,
      shows: 1,
      holds: 0,
      resumeTaps: 1,
      cycles: 3,
      stale: 0,
      remaining: 0,
    },
  })
  const gestures = record['gestures']

  assertRecord(gestures)
  assert.deepStrictEqual(gestures['scales'], [
    [1.2, 1.2, 1.44],
    [1.2, 1.2, 1.44],
  ])
  const delay = background['pressMs']
  const away = background['awayMs']

  assert.ok(typeof delay === 'number' && delay > 0 && delay < 2000)
  assert.ok(typeof away === 'number' && Number.isFinite(away) && away >= 3000)
  const fps = game['fps']
  const callbacks = game['panCallbacks']
  const slow = game['framesOver25Ms']

  assert.ok(typeof fps === 'number' && Number.isFinite(fps) && fps > 0)
  assert.ok(
    typeof callbacks === 'number'
      && Number.isSafeInteger(callbacks)
      && callbacks > 0,
  )
  assert.ok(typeof slow === 'number' && Number.isSafeInteger(slow) && slow >= 0)
  const scroll = record['scroll']

  assertRecord(scroll)

  for (const surface of ['free', 'locked']) {
    assert.deepStrictEqual(
      scroll[surface],
      {
        move: 30,
        completed: 29,
        distanceX: 120,
        tap: 0,
        hold: 0,
        maxScroll: 0,
        scrollTop: 0,
        updates: 29,
        topDelta: 0,
      },
      surface,
    )
  }
}

/**
 * Unpack the shared device header and the counters asserted on every round.
 * @param record - Both runs of the same harness in alternating order.
 * @param platform - Expected device directory.
 * @returns Six samples for each build.
 */
function readRounds(record: Record<string, unknown>, platform: string) {
  const environment = record['environment']
  const checks = record['checks']
  const rounds = record['rounds']

  assertRecord(environment)
  assertRecord(checks)
  assert.equal(environment['platform'], platform)
  assert.equal(checks['surface'], 'locked')
  assert.equal(checks['move'], 600)
  assert.equal(checks['updates'], 598)
  assert.ok(Array.isArray(rounds) && rounds.length === ORDERS.length)
  const logs = {
    B: [] as string[],
    C: [] as string[],
  }

  for (const [index, order] of ORDERS.entries()) {
    const rows: unknown = rounds[index]

    assert.ok(Array.isArray(rows) && rows.length === order.length)

    for (const [position, stage] of order.split('').entries()) {
      const row: unknown = rows[position]

      assertRecord(row)
      assert.equal(row['stage'], stage, 'Unexpected replay order')
      assert.equal(row['distanceX'], 2000)
      assert.ok(typeof row['feedMs'] === 'number' && row['feedMs'] > 0)
      assert.equal(row['completed'], 598)
      assert.ok(stage === 'B' || stage === 'C')
      const sample = {
        ...environment,
        ...checks,
        ...row,
      }

      assert.partialDeepStrictEqual(sample, environment)
      assert.partialDeepStrictEqual(sample, checks)
      logs[stage].push(JSON.stringify(sample))
    }
  }

  return logs
}

/**
 * Apply the same validation as a manual three-run log to each half.
 * @param lines - The two three-run series for one build.
 * @returns Combined validated series.
 */
function combineRuns(lines: string[]) {
  const first = parseDeviceRuns(lines.slice(0, 3).join('\n'))
  const second = parseDeviceRuns(lines.slice(3).join('\n'))

  assert.deepEqual(first.environment, second.environment)

  return {
    environment: first.environment,
    samples: [...first.samples, ...second.samples],
  }
}

/**
 * Bind a review to both builds, the measured rows and all six captures.
 * @param dir - Directory of a physical device recording.
 * @param platform - Expected operating system.
 * @param build - Current source fingerprint.
 * @returns Verified comparison and stable review identity.
 */
export function compareReplay(dir: string, platform: string, build: string) {
  const record = readJsonRecord(join(dir, REPLAY_FILE))
  const baseline = record['baseline']

  assert.ok(typeof baseline === 'string' && /^[a-f0-9]{64}$/.test(baseline))
  assert.notEqual(baseline, build, 'Expected a distinct baseline')
  assert.equal(record['candidate'], build, 'Candidate build is stale')
  checkScenarios(record)
  const logs = readRounds(record, platform)
  const captures = REPLAY_CAPTURES.map(file => {
    const bytes = readFileSync(join(dir, file))

    assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', file)

    return createHash('sha256').update(bytes).digest('hex')
  })

  assert.equal(
    new Set(captures).size,
    captures.length,
    'Reused replay evidence',
  )
  const sampleId = createHash('sha256')
    .update(JSON.stringify([record, captures]))
    .digest('hex')

  return {
    ...compareRunMetrics(combineRuns(logs.B), combineRuns(logs.C)),
    baseline,
    candidate: build,
    sampleId,
  }
}
