import { readFileSync } from 'node:fs'
import { readBatch, readLimits } from './readReport.ts'
import { compare, LIMITS, summarizeBatch } from './series.ts'

function load(file: string): unknown {
  return JSON.parse(readFileSync(file, 'utf8'))
}

function main(args: string[]) {
  const [first, second, config] = args

  if (first === undefined || args.length > 3) {
    throw new Error(
      'Usage: pnpm run bench:native baseline.json [current.json [limits.json]]',
    )
  }

  const baseline = readBatch(load(first))
  const summary = summarizeBatch(baseline)

  if (second === undefined) {
    console.log(
      JSON.stringify(
        {
          batch: baseline,
          summary,
        },
        null,
        2,
      ),
    )

    return summary.issues.length ? 2 : 0
  }

  const current = readBatch(load(second))
  const limits = config !== undefined ? readLimits(load(config)) : LIMITS
  const comparison = compare(baseline, current, limits)

  console.log(
    JSON.stringify(
      {
        baseline: {
          batch: baseline,
          summary,
        },
        current: {
          batch: current,
          summary: summarizeBatch(current),
        },
        limits,
        comparison,
      },
      null,
      2,
    ),
  )

  if (comparison.status === 'inconclusive') {
    return 2
  }

  return comparison.status === 'regression' ? 1 : 0
}

try {
  process.exitCode = main(process.argv.slice(2))
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 2
}
