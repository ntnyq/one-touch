import { BLOCK_MS, WINDOW_MS, outcome } from './metrics.ts'
import type { Report, Scenario } from './metrics.ts'

export const ROUND_COUNTS = [1, 3, 5, 10] as const
export const RATES = [60, 90, 120] as const

export interface Plan {
  scenario: Scenario
  hz: number
  device: string
  build: string
  platform: string
  version: string
  development: boolean
  rounds: number
  warmup: boolean
}

export interface Batch extends Plan {
  format: 1
  started: string
  samples: Report[]
}

export interface Session {
  batch: Batch
  warming: boolean
}

export function begin(plan: Plan): Session {
  return {
    warming: plan.warmup,
    batch: {
      ...plan,
      format: 1,
      started: new Date().toISOString(),
      samples: [],
    },
  }
}

export function advance(session: Session, sample: Report): Session {
  const { batch, warming } = session

  if (
    sample.scenario !== batch.scenario
    || sample.hz !== batch.hz
    || batch.samples.length >= batch.rounds
  ) {
    throw new RangeError('Unexpected sample')
  }

  return {
    warming: false,
    batch: warming
      ? batch
      : {
          ...batch,
          samples: [...batch.samples, sample],
        },
  }
}

function reject(sample: Report) {
  const { scenario, total, events } = sample

  if (!total || total.duration < WINDOW_MS) {
    return 'Incomplete window'
  }

  if (scenario === 'Race') {
    return events.pans + events.holds === 1 ? null : 'Expected one winner'
  }

  if (scenario === 'Interrupt') {
    return events.animation === 'cancelled' && events.pans === 1
      ? null
      : 'Missing interruption'
  }

  return rejectPlayback(sample)
}

function rejectPlayback(sample: Report) {
  const { scenario, total, events, blockedMs, blockedFps } = sample

  if (
    events.animation !== 'completed'
    || events.pans
    || (total?.moving ?? 0) < 2
  ) {
    return 'Playback incomplete'
  }

  if (
    scenario === 'Block JS'
    && (blockedMs === null || blockedMs < BLOCK_MS - 1 || blockedFps === null)
  ) {
    return 'Incomplete stall'
  }

  return null
}

export function median(values: number[]) {
  values.sort((a, b) => a - b)
  const mid = Math.floor(values.length / 2)

  return (
    ((values[mid] ?? 0) + (values[Math.floor((values.length - 1) / 2)] ?? 0))
    / 2
  )
}

function metrics(samples: Report[]) {
  const totals = samples.flatMap(sample => (sample.total ? [sample.total] : []))
  const blocks = samples.filter(sample => sample.blockedFps !== null)

  return {
    fps: median(totals.map(t => t.fps)),
    p95: median(totals.map(t => t.p95)),
    max: median(totals.map(t => t.max)),
    slowPercent: median(totals.map(t => (100 * t.slow) / t.intervals)),
    blockedFps: blocks.length
      ? median(blocks.map(s => s.blockedFps ?? 0))
      : null,
    changesPerSecond: blocks.length
      ? median(
          blocks.map(
            s => (1000 * (s.blocked?.moving ?? 0)) / (s.blockedMs ?? 1),
          ),
        )
      : null,
  }
}

export function summarizeBatch(batch: Batch) {
  const valid: Report[] = []
  const rejected: { round: number; reason: string }[] = []

  for (const [index, sample] of batch.samples.entries()) {
    const reason = reject(sample)

    if (reason) {
      rejected.push({
        round: index + 1,
        reason,
      })
    } else {
      valid.push(sample)
    }
  }

  const winners = new Set(valid.map(s => outcome(s.scenario, s.events)))
  const issues = validateBatch(batch, rejected.length, winners.size)

  return {
    valid: valid.length,
    rejected,
    issues,
    outcome: winners.size === 1 ? [...winners][0] : null,
    median: valid.length ? metrics(valid) : null,
    worstGap: valid.length
      ? Math.max(...valid.map(s => s.total?.max ?? 0))
      : null,
  }
}

function validateBatch(batch: Batch, rejected: number, winners: number) {
  const issues: string[] = []

  if (!batch.device.trim()) {
    issues.push('Missing device label')
  }

  if (batch.rounds < 3) {
    issues.push('Need at least 3 rounds')
  }

  if (batch.samples.length !== batch.rounds || rejected) {
    issues.push('Incomplete or invalid rounds')
  }

  if (winners > 1) {
    issues.push('Mixed race winners')
  }

  return issues
}

export const LIMITS = {
  fps: 5,
  p95: 15,
  max: 25,
  slowPercent: 2,
  blockedFps: 10,
  changesPerSecond: 10,
}

export type Metric = keyof typeof LIMITS
export const METRICS: Metric[] = [
  'fps',
  'p95',
  'max',
  'slowPercent',
  'blockedFps',
  'changesPerSecond',
]

function delta(metric: Metric, base: number, current: number, limit: number) {
  const absolute = metric === 'slowPercent'
  const drop =
    metric === 'fps' || metric === 'blockedFps' || metric === 'changesPerSecond'
  const change = current - base
  const allowed = absolute ? limit : (base * limit) / 100
  const bad = (drop ? -change : change) > allowed + 1e-9

  return {
    metric,
    base,
    current,
    change,
    percent: base === 0 ? null : (100 * change) / base,
    limit,
    unit: absolute ? 'pp' : '%',
    bad,
  }
}

const MATCH_FIELDS = [
  'platform',
  'version',
  'development',
  'device',
  'scenario',
  'hz',
  'rounds',
  'warmup',
] as const

export function profile(batch: Batch) {
  return JSON.stringify([
    ...MATCH_FIELDS.map(key => batch[key]),
    summarizeBatch(batch).outcome,
  ])
}

export function compare(base: Batch, current: Batch, limits = LIMITS) {
  const a = summarizeBatch(base)
  const b = summarizeBatch(current)
  const issues = [
    ...a.issues.map(issue => `Baseline: ${issue}`),
    ...b.issues.map(issue => `Current: ${issue}`),
  ]

  for (const key of MATCH_FIELDS) {
    if (base[key] !== current[key]) {
      issues.push(`Mismatch: ${key}`)
    }
  }

  if (a.outcome !== b.outcome) {
    issues.push('Different gesture outcomes')
  }

  if (issues.length || !a.median || !b.median) {
    return {
      status: 'inconclusive',
      issues,
      changes: [],
    }
  }

  const changes = METRICS.flatMap(metric => {
    const before = a.median?.[metric]
    const after = b.median?.[metric]

    if (typeof before !== 'number' || typeof after !== 'number') {
      return []
    }

    return [delta(metric, before, after, limits[metric])]
  })

  return {
    status: changes.some(row => row.bad) ? 'regression' : 'pass',
    issues,
    changes,
  }
}

export interface Lab {
  session: Session | null
  result: Batch | null
}

// A late callback from a discarded round cannot finish the next run.
export function receive(
  state: Lab,
  source: Session | null,
  value: Report | null,
): Lab {
  if (!source || source !== state.session) {
    return state
  }

  if (!value) {
    return {
      ...state,
      session: null,
    }
  }

  const session = advance(source, value)
  const { batch } = session

  if (batch.samples.length === batch.rounds) {
    return {
      session: null,
      result: batch,
    }
  }

  return {
    ...state,
    session,
  }
}
