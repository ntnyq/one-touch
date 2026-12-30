import assert from 'node:assert/strict'

const fields = [
  'platform',
  'model',
  'system',
  'version',
  'SDKVersion',
  'pixelRatio',
] as const
const metrics: string[] = [
  'move',
  'elapsedMs',
  'feedMs',
  'updatesPerSecond',
  'callbackP95Ms',
]

export function record(
  sample: unknown,
): asserts sample is Record<string, unknown> {
  assert.ok(
    sample !== null && typeof sample === 'object' && !Array.isArray(sample),
    'Expected a device sample',
  )
}

export function parse(line: string) {
  const sample: unknown = JSON.parse(line)

  record(sample)

  return sample
}

export function readRuns(text: string) {
  const samples = text.trim().split(/\r?\n/).map(parse)

  assert.equal(samples.length, 3, 'Expected three runs')
  const [first] = samples

  assert.ok(first)
  assert.ok(
    first['platform'] === 'ios' || first['platform'] === 'android',
    'Expected ios or android',
  )

  for (const key of fields) {
    const value: unknown = first[key]

    assert.ok(
      key === 'pixelRatio'
        ? typeof value === 'number' && Number.isFinite(value) && value > 0
        : typeof value === 'string' && value.trim().length > 0,
      key,
    )
  }

  const environment = Object.fromEntries(fields.map(key => [key, first[key]]))

  for (const sample of samples) {
    assert.partialDeepStrictEqual(sample, {
      ...environment,
      start: 1,
      end: 1,
      hide: 0,
      cancel: 0,
      tap: 0,
      hold: 0,
      maxScroll: 0,
    })
    const updates = sample['updates']

    assert.ok(
      typeof updates === 'number' && Number.isInteger(updates) && updates > 0,
    )
    assert.equal(sample['completed'], updates, 'Wait for all setData callbacks')

    for (const key of metrics) {
      const value = sample[key]

      assert.ok(
        typeof value === 'number' && Number.isFinite(value) && value >= 0,
        key,
      )
    }

    assert.equal(
      sample['updatesPerSecond'],
      Math.round((1000 * updates) / Number(sample['elapsedMs'])),
      'Inconsistent update rate',
    )
    assert.ok(
      Number.isSafeInteger(sample['move'])
        && Number(sample['feedMs']) <= Number(sample['elapsedMs']),
      'Invalid movement counters',
    )
    assert.ok(
      Number(sample['move']) > 0
        && Math.abs(Number(sample['elapsedMs']) - 10000) <= 1000,
      'Expected a 10 s drag (±1 s)',
    )
  }

  return {
    environment,
    samples,
  }
}

export function compareDevices(before: string, after: string) {
  return compareRuns(readRuns(before), readRuns(after))
}

export function compareRuns(
  baseline: ReturnType<typeof readRuns>,
  candidate: ReturnType<typeof readRuns>,
) {
  assert.deepEqual(
    candidate.environment,
    baseline.environment,
    'Device or runtime changed',
  )
  const keys = [...metrics]

  if (
    [...baseline.samples, ...candidate.samples].every(
      row =>
        typeof row['distanceX'] === 'number'
        && Number.isFinite(row['distanceX']),
    )
  ) {
    keys.push('distanceX')
  }

  const results = keys.map(metric => {
    const median = (runs: typeof baseline) =>
      Number(
        runs.samples
          .map(row => Number(row[metric]))
          .toSorted((a, b) => a - b)[1],
      )
    const from = median(baseline)
    const to = median(candidate)

    return {
      metric,
      baseline: from,
      candidate: to,
      delta: to - from,
    }
  })

  return {
    environment: baseline.environment,
    results,
  }
}
