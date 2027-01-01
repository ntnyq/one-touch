import { appendFileSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  getPackageEntryPath,
  resolveWorkspaceSource,
} from '../scripts/packages.ts'
import {
  BENCHMARK_ENTRIES,
  buildBenchmarkBundle,
  getGzipBytes,
} from './bundle.ts'

/**
 * Host runtimes excluded from the framework adapter measurements.
 */
const FRAMEWORKS = ['react', 'vue'] as const

/**
 * Reject preset code in the explicit Tap consumer.
 * @param modules - Module identifiers retained in the emitted chunk.
 */
function assertOnlyTapRecognizer(modules: readonly string[]) {
  const gestures = modules
    .map(name => name.replaceAll('\\', '/'))
    .filter(name => /recognizers\/src\/(core|gestures\/)/.test(name))

  if (gestures.length !== 1 || gestures[0]?.endsWith('/tap.ts') !== true) {
    throw new Error(`Expected only Tap, found ${gestures.join(', ')}`)
  }
}

/**
 * Build the same public imports against either checkout with one toolchain.
 * @param root - Source tree, which needs no installed dependencies.
 * @param entry - Aggregate source entry or virtual consumer factory.
 * @param source - Consumer module body for a virtual entry.
 * @returns Compressed size of a single self-contained ES module.
 */
async function measureGzipBytes(root: string, entry: string, source?: string) {
  const id = resolve(root, entry)
  const chunk = await buildBenchmarkBundle(id, {
    external: FRAMEWORKS,
    plugins: [
      {
        name: 'workspace',
        resolveId(name) {
          if (name === id) {
            return id
          }

          const path = resolveWorkspaceSource(name)

          return path !== undefined ? resolve(root, path) : null
        },
        load(name) {
          return name === id ? source : null
        },
      },
    ],
  })

  if (source?.includes('usePluginGesture') === true) {
    assertOnlyTapRecognizer(chunk.moduleIds)
  }

  return getGzipBytes(chunk.code)
}

/**
 * Generate a minimal consumer of the default preset or selected recognizers.
 * @param list - Default or a comma-separated list of recognizer names.
 * @returns A module exposing a gesture factory for tree-shaking comparisons.
 */
function createGestureConsumerSource(list: string) {
  if (list === 'Default') {
    return "import {createGesture} from 'one-touch';export const make=()=>createGesture()"
  }

  const names = list.split(',').map(name => `create${name}`)
  const plugins = names.map(name => `${name}()`).join(',')

  return `import {createManager} from 'one-touch/manager';import {${names.join(',')}} from 'one-touch/recognizers';export const make=()=>createManager({plugins:[${plugins}]})`
}

/**
 * Bundle an in-memory consumer from the root of the selected checkout.
 * @param root - Repository checkout to measure.
 * @param source - Consumer module body.
 * @returns Compressed size in bytes.
 */
function measureConsumerSize(root: string, source: string) {
  return measureGzipBytes(root, 'measure.ts', source)
}

/**
 * Keep complete exports distinct from tree-shaken factory comparisons.
 * @param root - Repository checkout to measure.
 * @returns Entry names and gzip byte counts.
 */
async function collectBundleSizes(root: string) {
  const result = new Map<string, Promise<number>>()

  for (const entry of BENCHMARK_ENTRIES.toReversed()) {
    result.set(entry, measureGzipBytes(root, getPackageEntryPath(entry)))
  }

  for (const list of [
    'Default',
    'Tap',
    'Pan',
    'Tap,Pan',
    'Pinch,Rotate',
    'Tap,LongPress,Pan,Swipe',
  ]) {
    result.set(
      list,
      measureConsumerSize(root, createGestureConsumerSource(list)),
    )
  }

  for (const framework of FRAMEWORKS) {
    const entry = `one-touch/${framework}`

    result.set(
      framework,
      measureConsumerSize(
        root,
        `import {useGesture} from '${entry}';export const useDemo=onTap=>useGesture({onTap})`,
      ),
    )

    if (
      readFileSync(
        resolve(root, getPackageEntryPath(framework)),
        'utf8',
      ).includes('usePluginGesture')
    ) {
      result.set(
        `${framework}/Tap`,
        measureConsumerSize(
          root,
          `import {usePluginGesture} from '${entry}';import {createTap} from 'one-touch/recognizers';const plugins=[createTap()];export const useDemo=onTap=>usePluginGesture({plugins,onTap})`,
        ),
      )
    }
  }

  return new Map(
    await Promise.all(
      [...result].map(async ([entry, size]) => [entry, await size] as const),
    ),
  )
}

/**
 * Advisory gzip limits in KiB for entries with all runtime exports.
 */
const budgetKiB = new Map([
  ['index', 16],
  ['core', 3],
])
/**
 * Optional base checkout supplied by CI.
 */
const base =
  process.argv[2] !== undefined
    ? await collectBundleSizes(process.argv[2])
    : undefined
/**
 * GitHub job summary and local report use the same byte counts.
 */
const rows = [
  '| Entry | gzip B | Base B | Delta B |',
  '| --- | ---: | ---: | ---: |',
]

for (const [entry, bytes] of await collectBundleSizes('.')) {
  const previous = base?.get(entry)

  rows.push(
    `| ${entry} | ${bytes} | ${previous ?? '—'} | ${previous === undefined ? '—' : bytes - previous} |`,
  )

  const limit = budgetKiB.get(entry)

  if (limit !== undefined && bytes > limit * 1024) {
    console.warn(
      `::warning::${entry} exceeds ${limit} KiB by ${bytes - limit * 1024} bytes`,
    )
  }
}

/**
 * Render the table once for stdout and the optional GitHub job summary.
 */
const report = rows.join('\n')

console.log(report)

if (process.env['GITHUB_STEP_SUMMARY'] !== undefined) {
  appendFileSync(process.env['GITHUB_STEP_SUMMARY'], `${report}\n`)
}
