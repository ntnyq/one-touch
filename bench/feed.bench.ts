import { ok } from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { cpus, platform, release, arch } from 'node:os'
import { gzipSync } from 'node:zlib'
import { rolldown, VERSION } from 'rolldown'
import { afterAll, beforeAll, describe, test } from 'vitest'
import type { BenchResult } from 'vitest'
import { version as vitestVersion } from 'vitest/package.json'
import type {
  GestureInput,
  GestureInstance,
} from '../packages/one-touch/src/core.ts'

/**
 * Sessions discarded before timing each workload.
 */
const warmup = 50
/**
 * Measured sessions per workload.
 */
const rounds = 200

/**
 * Generate a complete drag or pinch, including the final release.
 * @param count - Number of simultaneous contacts.
 * @param interval - Simulated milliseconds between samples.
 * @returns Reusable normalized frames.
 */
function trace(count: number, interval: number): GestureInput[] {
  return Array.from(
    {
      length: 122,
    },
    (_, i) => {
      const changedPoints = Array.from(
        {
          length: count,
        },
        (_item, id) => ({
          id,
          x: id ? 300 + i : i * 2,
          y: id * 60 + i,
        }),
      )

      const phase = i === 121 ? 'end' : 'move'

      return {
        type: i === 0 ? 'start' : phase,
        timeStamp: i * interval,
        points: i === 121 ? [] : changedPoints,
        changedPoints,
      }
    },
  )
}

console.log(
  cpus()[0]?.model,
  platform(),
  release(),
  arch(),
  process.version,
  VERSION,
  {
    warmup,
    rounds,
  },
)

/**
 * Check the runtime export of a locally compiled workspace entry.
 * @param value - Imported ESM namespace.
 * @returns Whether the bundle exposes the expected factory.
 */
function isBundle(
  value: unknown,
): value is { createGesture: () => GestureInstance } {
  return (
    typeof value === 'object'
    && value !== null
    && 'createGesture' in value
    && typeof value.createGesture === 'function'
  )
}

/**
 * Bundle each entry separately so timings exclude compilation and loading.
 * @param entry - Aggregate source entry without its extension.
 * @returns Gesture factory and gzip size in bytes.
 */
async function loadBundle(entry: string) {
  const build = await rolldown({
    input: `packages/one-touch/src/${entry}.ts`,
    platform: 'neutral',
  })

  try {
    const { output } = await build.generate({
      format: 'esm',
      minify: true,
    })
    const [chunk] = output

    if (output.length !== 1 || chunk.imports.length) {
      throw new Error('Expected one self-contained bundle')
    }

    const bundle: unknown = await import(
      `data:text/javascript;base64,${Buffer.from(chunk.code).toString('base64')}`
    )

    if (!isBundle(bundle)) {
      throw new Error('Missing gesture factory')
    }

    const gzipBytes = gzipSync(chunk.code, {
      level: 9,
    }).length

    console.log(entry, {
      gzipBytes,
    })

    return {
      createGesture: bundle.createGesture,
      gzipBytes,
    }
  } finally {
    await build.close()
  }
}

/**
 * Read the nearest-rank P95 from Vitest's sorted millisecond samples.
 * @param latency - Timing statistics for one workload.
 * @param expected - Number of frames across all measured sessions.
 * @returns Per-frame latency in microseconds.
 */
function getP95us(latency: BenchResult['latency'], expected: number) {
  const { samples } = latency

  if (samples?.length !== expected) {
    throw new Error('Unexpected benchmark sample count')
  }

  const p95 = samples[Math.ceil(samples.length * 0.95) - 1]

  ok(p95 !== undefined)

  return (p95 * 1000).toFixed(3)
}

const entries = ['core', 'index']
const workloads = [
  [
    'drag8ms',
    {
      en: 'Single-finger drag',
      zh: '单指拖动',
    },
    trace(1, 8),
  ],
  [
    'pinch33ms',
    {
      en: 'Two-finger pinch',
      zh: '双指缩放',
    },
    trace(2, 33),
  ],
] as const
const rows: { en: string; zh: string }[] = []
const throughputFormat = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

for (const entry of entries) {
  describe(entry, () => {
    let bundle: Awaited<ReturnType<typeof loadBundle>>

    beforeAll(async () => {
      bundle = await loadBundle(entry)
    })

    for (const [name, label, frames] of workloads) {
      test(name, async ({ bench }) => {
        let gesture: GestureInstance
        let index = 0
        let frame: GestureInput
        let accepted: ReturnType<GestureInstance['feed']> | null

        const task = bench(
          'feed',
          {
            async: false,
            beforeEach() {
              if (index === 0) {
                gesture = bundle.createGesture()
              }

              const next = frames[index]

              ok(next)
              frame = next
              // Keep a thrown feed error distinct from a rejected frame (undefined).
              accepted = null
            },
            afterEach() {
              index++

              if (index === frames.length || !accepted) {
                gesture.destroy()
                index = 0
              }

              if (accepted === undefined) {
                throw new Error('Rejected benchmark input')
              }
            },
          },
          () => {
            accepted = gesture.feed(frame)
          },
        )

        const { latency, throughput } = await task.run({
          warmupTime: 0,
          warmupIterations: warmup * frames.length,
          time: 0,
          iterations: rounds * frames.length,
          retainSamples: true,
        })

        const p95us = getP95us(latency, rounds * frames.length)
        const packageName = entry === 'core' ? 'one-touch/core' : 'one-touch'
        const hz = throughputFormat.format(throughput.mean)

        const metrics = `| ${bundle.gzipBytes} | ${latency.samplesCount} | ${p95us} | ${hz} | ±${latency.rme.toFixed(2)}% |`

        rows.push({
          en: `| \`${packageName}\` | ${label.en} ${metrics}`,
          zh: `| \`${packageName}\` | ${label.zh} ${metrics}`,
        })
        console.log(entry, {
          [`${name}P95us`]: p95us,
        })
      })
    }
  })
}

async function prepareReadme(filename: string, lines: string[]) {
  const { format } = await import('oxfmt')
  const path = new URL(filename, import.meta.url)
  const readme = await readFile(path, 'utf8')
  const start = '<!-- bench:start -->'
  const end = '<!-- bench:end -->'
  const from = readme.indexOf(start)
  const to = readme.indexOf(end)

  ok(
    from >= 0
      && to > from
      && from === readme.lastIndexOf(start)
      && to === readme.lastIndexOf(end),
    `Invalid benchmark markers in ${filename}`,
  )

  const { code, errors } = await format(filename, lines.join('\n'))

  ok(!errors.length, `Failed to format benchmark results in ${filename}`)

  return {
    path,
    content: `${readme.slice(0, from + start.length)}\n\n${code}\n${readme.slice(to)}`,
  }
}

afterAll(async () => {
  if (
    process.env['npm_lifecycle_event'] !== 'bench:update'
    || rows.length !== entries.length * workloads.length
  ) {
    return
  }

  const timestamp = new Date().toISOString()
  const system = `${cpus()[0]?.model}, ${platform()} ${release()} (${arch()})`
  const versions = `Node.js ${process.versions.node}, Vitest ${vitestVersion}, Rolldown ${VERSION}`
  const reports = [
    {
      filename: 'README.md',
      locale: 'en',
      summary: `Run at ${timestamp} with ${warmup} warmup sessions and ${rounds} measured sessions per workload.`,
      environment: `Environment: ${system}, ${versions}.`,
      header:
        '| Entry point | Workload | gzip bytes | Samples | P95 (μs) | Calls/s | Latency RME |',
    },
    {
      filename: 'README.zh-CN.md',
      locale: 'zh',
      summary: `运行时间为 ${timestamp}。每组预热 ${warmup} 次会话，测量 ${rounds} 次会话。`,
      environment: `运行环境为 ${system}，${versions}。`,
      header:
        '| 入口 | 场景 | gzip 字节 | 样本数 | P95（μs） | 吞吐量（次/秒） | 耗时 RME |',
    },
  ] as const

  const updates = await Promise.all(
    reports.map(({ filename, locale, summary, environment, header }) =>
      prepareReadme(filename, [
        summary,
        '',
        environment,
        '',
        header,
        '| --- | --- | ---: | ---: | ---: | ---: | ---: |',
        ...rows.map(row => row[locale]),
      ]),
    ),
  )

  await Promise.all(
    updates.map(({ path, content }) => writeFile(path, content)),
  )
})
