import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { pin, record } from './archive.mts'
import { report } from './metrics.ts'
import { begin } from './series.ts'

export function synthetic(
  platform: 'ios' | 'android',
  day: number,
  ms: number,
) {
  const { batch } = begin({
    platform,
    device: `synthetic-${platform}`,
    version: 'demo',
    development: false,
    build: day === 7 ? 'candidate' : 'reference',
    scenario: 'Baseline',
    hz: 60,
    warmup: true,
    rounds: 3,
  })

  batch.started = new Date(Date.UTC(2026, 0, day)).toISOString()
  const frames = Array.from(
    {
      length: Math.ceil(4000 / ms) + 1,
    },
    (_, i) => ({
      timestamp: i * ms,
      wall: i * ms,
      x: i,
    }),
  )

  batch.samples = Array.from(
    {
      length: 3,
    },
    () =>
      report({
        frames,
        hz: 60,
        scenario: 'Baseline',
        events: {
          animation: 'completed',
          pans: 0,
          holds: 0,
        },
        block: null,
      }),
  )

  return batch
}

export function demo(root: string) {
  mkdirSync(dirname(root), {
    recursive: true,
  })
  mkdirSync(root)

  for (const folder of ['current', 'slower']) {
    mkdirSync(join(root, folder))
  }

  for (const platform of ['ios', 'android'] as const) {
    const ms = platform === 'ios' ? 16 : 18

    for (const [index, drift] of [-0.5, -0.25, 0, 0.25, 0.5].entries()) {
      record(root, synthetic(platform, index + 1, ms + drift))
    }

    pin(root, platform, synthetic(platform, 6, ms), false)

    for (const folder of ['current', 'slower']) {
      const extra = folder === 'slower' && platform === 'android' ? 8 : 0
      const batch = synthetic(platform, 7, ms + extra)

      writeFileSync(
        join(root, folder, `${platform}.json`),
        `${JSON.stringify(
          {
            batch,
          },
          null,
          2,
        )}\n`,
      )
    }
  }

  return {
    synthetic: true,
    root,
  }
}
