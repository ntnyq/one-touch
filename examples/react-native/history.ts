import {
  compare,
  LIMITS,
  median,
  METRICS,
  profile,
  summarizeBatch,
} from './series.ts'
import type { Batch, Metric } from './series.ts'

export interface Reference {
  name: string
  batch: Batch
}

export function point(batch: Batch) {
  const summary = summarizeBatch(batch)
  const issues = [...summary.issues]

  if (!batch.build.trim()) {
    issues.push('Missing build label')
  }

  if (!batch.version.trim()) {
    issues.push('Missing OS version')
  }

  if (!summary.median || issues.length) {
    throw new Error(`${batch.device} ${batch.started}: ${issues.join(', ')}`)
  }

  return {
    started: batch.started,
    build: batch.build,
    time: Date.parse(batch.started),
    values: summary.median,
    worstGap: summary.worstGap,
  }
}

type Point = ReturnType<typeof point>

function series(points: Point[], metric: Metric) {
  return points.flatMap(item => {
    const value = item.values[metric]

    return value === null ? [] : [value]
  })
}

// Use only trusted repeats of the pinned build. Cap the influence of noisy history.
export function calibrate(batch: Batch, points: Point[], defaults = LIMITS) {
  const accepted = points
    .filter(
      item =>
        item.build === batch.build && item.time <= Date.parse(batch.started),
    )
    .slice(-20)
  const limits = {
    ...defaults,
  }
  const calibrated: Metric[] = []

  if (accepted.length >= 5) {
    for (const metric of METRICS) {
      const values = series(accepted, metric)

      if (!values.length) {
        continue
      }

      const middle = median(values)
      const mad = median(values.map(value => Math.abs(value - middle)))

      if (!middle && metric !== 'slowPercent') {
        continue
      }

      const noise =
        3 * 1.4826 * mad * (metric === 'slowPercent' ? 1 : 100 / middle)

      limits[metric] = Math.min(
        defaults[metric] * 2,
        Math.max(defaults[metric], noise),
      )
      calibrated.push(metric)
    }
  }

  return {
    count: accepted.length,
    calibrated,
    limits,
  }
}

function trend(points: Point[], metric: Metric) {
  const values = series(points, metric)
  const first = values[0]
  const last = values[values.length - 1]

  if (first === undefined || last === undefined) {
    return []
  }

  const window = values.slice(-5)

  return [
    {
      metric,
      first,
      last,
      change: last - first,
      percent: first === 0 ? null : (100 * (last - first)) / first,
      recentMedian: median(window),
      min: Math.min(...values),
      max: Math.max(...values),
    },
  ]
}

function timeline(batch: Batch, history: Batch[]) {
  const key = profile(batch)
  const known = new Map<number, Batch>()

  for (const item of [...history, batch]) {
    if (profile(item) !== key) {
      continue
    }

    const time = Date.parse(item.started)
    const existing = known.get(time)

    if (existing && JSON.stringify(existing) !== JSON.stringify(item)) {
      throw new Error(`Conflicting measurements at ${item.started}`)
    }

    known.set(time, item)
  }

  const ordered = [...known.values()].map(point)

  ordered.sort((a, b) => a.time - b.time)

  return ordered
}

export function analyze(ref: Reference, history: Batch[], limits = LIMITS) {
  const { batch, name } = ref
  const points = timeline(batch, history)
  const { samples, ...settings } = batch

  return {
    name,
    settings,
    outcome: summarizeBatch(batch).outcome,
    roundCount: samples.length,
    points,
    trend: METRICS.flatMap(metric => trend(points, metric)),
    calibration: calibrate(batch, points, limits),
  }
}

function indexBatches(batches: Batch[]) {
  const groups = new Map<string, Batch[]>()

  for (const batch of batches) {
    const key = profile(batch)
    const list = groups.get(key) ?? []

    list.push(batch)
    groups.set(key, list)
  }

  return groups
}

export function evaluate(
  refs: Reference[],
  history: Batch[],
  current: Batch[],
  limits = LIMITS,
) {
  const groups = indexBatches(current)
  const timelines = indexBatches(history)
  const issues: string[] = []

  if (!refs.length) {
    issues.push('No pinned baselines')
  }

  const results = refs.map(ref => {
    const key = profile(ref.batch)
    const info = analyze(ref, timelines.get(key) ?? [], limits)
    const matches = groups.get(key) ?? []

    groups.delete(key)
    const sample = matches[0]

    if (!sample || matches.length !== 1) {
      issues.push(
        `${ref.name}: expected one candidate, received ${matches.length}`,
      )

      return {
        ...info,
        comparison: null,
        current: null,
      }
    }

    const latest = info.points[info.points.length - 1]

    if (latest && Date.parse(sample.started) <= latest.time) {
      issues.push(`${ref.name}: candidate must be newer than history`)

      return {
        ...info,
        comparison: null,
        current: null,
      }
    }

    const comparison = compare(ref.batch, sample, info.calibration.limits)

    issues.push(...comparison.issues.map(reason => `${ref.name}: ${reason}`))

    return {
      ...info,
      comparison,
      current: point(sample),
    }
  })

  for (const key of groups.keys()) {
    issues.push(`No matching baseline: ${key}`)
  }

  const regression = results.some(
    item => item.comparison?.status === 'regression',
  )
  const status = regression ? 'regression' : 'pass'

  return {
    status: issues.length ? 'inconclusive' : status,
    issues,
    results,
  }
}
