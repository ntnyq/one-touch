import { SCENARIOS, outcome } from './metrics.ts'
import type { Report } from './metrics.ts'
import { LIMITS, RATES, ROUND_COUNTS } from './series.ts'
import type { Batch } from './series.ts'

function record(data: unknown): Record<string, unknown> {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    throw new TypeError('Expected a JSON object')
  }

  return Object.fromEntries(Object.entries(data))
}

function text(value: unknown) {
  if (typeof value !== 'string') {
    throw new TypeError('Expected text')
  }

  return value
}

function flag(value: unknown) {
  if (typeof value !== 'boolean') {
    throw new TypeError('Expected boolean')
  }

  return value
}

function choice<T extends string | number>(
  value: unknown,
  choices: readonly T[],
): T {
  const match = choices.find(item => item === value)

  if (match === undefined) {
    throw new RangeError(`Expected one of ${choices.join(', ')}`)
  }

  return match
}

function numeric(value: unknown) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new RangeError('Expected a finite nonnegative measurement')
  }

  return value
}

function count(value: unknown) {
  const n = numeric(value)

  if (!Number.isSafeInteger(n)) {
    throw new RangeError('Expected an integer count')
  }

  return n
}

function readIntervals(data: unknown) {
  if (data === null) {
    return null
  }

  const row = record(data)
  const duration = numeric(row['duration'])
  const intervals = count(row['intervals'])
  const max = numeric(row['max'])
  const p95 = numeric(row['p95'])
  const moving = count(row['moving'])
  const slow = count(row['slow'])

  if (
    Math.min(duration, intervals, p95) <= 0
    || p95 > max
    || max > duration
    || moving > intervals
    || slow > intervals
  ) {
    throw new RangeError('Invalid frame statistics')
  }

  const fps = (intervals * 1000) / duration

  if (!Number.isFinite(fps) || numeric(row['fps']) !== fps) {
    throw new RangeError('Inconsistent FPS')
  }

  return {
    duration,
    intervals,
    max,
    p95,
    moving,
    slow,
    fps,
  }
}

function optionalNumber(value: unknown) {
  return value === null ? null : numeric(value)
}

function readBlock(row: Record<string, unknown>) {
  const blocked = readIntervals(row['blocked'])
  const blockedMs = optionalNumber(row['blockedMs'])
  const blockedFrames = count(row['blockedFrames'])
  const blockedFps = optionalNumber(row['blockedFps'])

  if ((blocked?.intervals ?? 0) !== Math.max(0, blockedFrames - 1)) {
    throw new RangeError('Invalid blocked interval count')
  }

  if (
    blockedFps !== null
    && (blockedMs === null
      || blockedMs === 0
      || blockedFps !== (1000 * blockedFrames) / blockedMs)
  ) {
    throw new RangeError('Inconsistent blocked FPS')
  }

  return {
    blocked,
    blockedMs,
    blockedFrames,
    blockedFps,
  }
}

function readRound(
  input: unknown,
  scenario: Report['scenario'],
  hz: number,
): Report {
  const row = record(input)

  if (row['scenario'] !== scenario || row['hz'] !== hz) {
    throw new RangeError('Mixed sample settings')
  }

  const data = record(row['events'])
  const events = {
    pans: count(data['pans']),
    holds: count(data['holds']),
    animation: choice(data['animation'], [
      'idle',
      'running',
      'completed',
      'cancelled',
    ] as const),
  }
  const block = readBlock(row)

  if (
    scenario !== 'Block JS'
    && (block.blockedMs !== null || block.blockedFrames !== 0)
  ) {
    throw new RangeError('Unexpected JS stall')
  }

  return {
    scenario,
    hz,
    events,
    outcome: outcome(scenario, events),
    ...block,
    total: readIntervals(row['total']),
  }
}

// Ignore stored summaries and decisions. Always derive them from the recorded rounds.
export function readBatch(input: unknown): Batch {
  const batch = record(record(input)['batch'])
  const scenario = choice(batch['scenario'], SCENARIOS)
  const hz = choice(batch['hz'], RATES)
  const rounds = choice(batch['rounds'], ROUND_COUNTS)
  const samples = batch['samples']

  if (
    batch['format'] !== 1
    || !Array.isArray(samples)
    || samples.length !== rounds
  ) {
    throw new RangeError('Invalid report version or round count')
  }

  const started = text(batch['started'])

  if (!Number.isFinite(Date.parse(started))) {
    throw new RangeError('Invalid start time')
  }

  return {
    format: 1,
    scenario,
    hz,
    rounds,
    started,
    warmup: flag(batch['warmup']),
    development: flag(batch['development']),
    platform: choice(batch['platform'], ['ios', 'android'] as const),
    version: text(batch['version']),
    device: text(batch['device']).trim(),
    build: text(batch['build']),
    samples: samples.map(item => readRound(item, scenario, hz)),
  }
}

export function readLimits(input: unknown) {
  const overrides = record(input)
  const limits = {
    ...LIMITS,
  }

  for (const [key, value] of Object.entries(overrides)) {
    const metric = Object.keys(limits).find(name => name === key)

    if (metric === undefined) {
      throw new RangeError(`Unknown metric ${key}`)
    }

    Object.assign(limits, {
      [metric]: numeric(value),
    })
  }

  return limits
}
