import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  getPackageEntryPath,
  packagePaths,
  resolveWorkspaceSource,
} from '../scripts/packages.ts'
import {
  BENCHMARK_ENTRIES,
  buildBenchmarkBundle,
  measureBundleBytes,
} from './bundle.ts'
import { DOM_CONSUMER_SOURCE } from './domConsumer.ts'

/**
 * Host runtimes excluded from the framework adapter measurements.
 */
const FRAMEWORKS = ['react', 'vue'] as const

/**
 * Advisory gzip limits in KiB for entries with all runtime exports.
 */
const GZIP_BUDGET_KIB = new Map([
  ['index', 16],
  ['core', 3],
])
/**
 * Convert the advisory limits to bytes before comparing measured sizes.
 */
const BYTES_PER_KIB = 1024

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
 * @param consumer - Source and expected imports for a virtual consumer.
 * @returns Compressed size of a single self-contained ES module.
 */
async function measureEntryBytes(
  root: string,
  entry: string,
  consumer?: {
    source: string
    framework?: (typeof FRAMEWORKS)[number]
    onlyTap?: boolean
  },
) {
  const id = resolve(root, entry)
  const chunk = await buildBenchmarkBundle(id, {
    external: consumer?.framework === undefined ? [] : [consumer.framework],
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
          return name === id ? consumer?.source : null
        },
      },
    ],
  })

  if (consumer?.onlyTap === true) {
    assertOnlyTapRecognizer(chunk.moduleIds)
  }

  return measureBundleBytes(chunk.code)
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

  if (list === 'Default+DOM') {
    return DOM_CONSUMER_SOURCE
  }

  if (list === 'OnlyTap') {
    return "import {createGesture} from 'one-touch';export const make=()=>createGesture({only:['tap']})"
  }

  const names = list.split(',').map(name => `create${name}`)
  const plugins = names.map(name => `${name}()`).join(',')

  return `import {createManager} from 'one-touch/manager';import {${names.join(',')}} from 'one-touch/recognizers';export const make=()=>createManager({plugins:[${plugins}]})`
}

/**
 * Older presets silently ignore only, so their full preset is not a valid baseline.
 * @param root - Reference checkout with published declaration snapshots.
 * @returns Whether the preset exposes a selection option.
 */
function supportsPresetSelection(root: string) {
  const directory = packagePaths.get('recognizers')

  if (directory === undefined) {
    throw new Error('Missing recognizers package')
  }

  const snapshot = resolve(
    root,
    directory,
    '__snapshots__/tsnapi/index.snapshot.d.ts',
  )

  return (
    existsSync(snapshot) && /\bonly\??\s*:/.test(readFileSync(snapshot, 'utf8'))
  )
}

/**
 * Keep complete exports distinct from tree-shaken factory comparisons.
 * @param root - Repository checkout to measure.
 * @returns Entry names and compressed byte counts.
 */
async function collectBundleSizes(root: string) {
  const result = new Map<string, ReturnType<typeof measureEntryBytes>>()

  for (const entry of BENCHMARK_ENTRIES.toReversed()) {
    result.set(entry, measureEntryBytes(root, getPackageEntryPath(entry)))
  }

  for (const list of [
    'Default',
    'Default+DOM',
    'OnlyTap',
    'Tap',
    'Pan',
    'Tap,Pan',
    'Pinch,Rotate',
    'Tap,LongPress,Pan,Swipe',
  ]) {
    if (list === 'OnlyTap' && !supportsPresetSelection(root)) {
      continue
    }

    result.set(
      list,
      measureEntryBytes(root, 'measure.ts', {
        source: createGestureConsumerSource(list),
        onlyTap: list === 'Tap',
      }),
    )
  }

  for (const framework of FRAMEWORKS) {
    const entry = `one-touch/${framework}`

    result.set(
      framework,
      measureEntryBytes(root, 'measure.ts', {
        framework,
        source: `import {useGesture} from '${entry}';export const useDemo=onTap=>useGesture({onTap})`,
      }),
    )

    if (
      readFileSync(
        resolve(root, getPackageEntryPath(framework)),
        'utf8',
      ).includes('usePluginGesture')
    ) {
      result.set(
        `${framework}/Tap`,
        measureEntryBytes(root, 'measure.ts', {
          framework,
          onlyTap: true,
          source: `import {usePluginGesture} from '${entry}';import {createTap} from 'one-touch/recognizers';const plugins=[createTap()];export const useDemo=onTap=>usePluginGesture({plugins,onTap})`,
        }),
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
  '| Entry | gzip B | Base gzip B | Δ gzip B | Brotli B | Base Brotli B | Δ Brotli B |',
  '| --- | ---: | ---: | ---: | ---: | ---: | ---: |',
]

for (const [entry, bytes] of await collectBundleSizes('.')) {
  const previous = base?.get(entry)

  const cells = (['gzip', 'brotli'] as const).flatMap(codec => {
    const current = bytes[codec]
    const baseline = previous?.[codec]

    return [
      current,
      baseline ?? '—',
      baseline === undefined ? '—' : current - baseline,
    ]
  })

  rows.push(`| ${entry} | ${cells.join(' | ')} |`)

  const limit = GZIP_BUDGET_KIB.get(entry)

  if (limit !== undefined && bytes.gzip > limit * BYTES_PER_KIB) {
    console.warn(
      `::warning::${entry} gzip exceeds ${limit} KiB by ${bytes.gzip - limit * BYTES_PER_KIB} bytes`,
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
