import { appendFileSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { rolldown } from 'rolldown'
import { packagePaths } from '../scripts/packages.ts'

/**
 * Reject preset code in the explicit Tap consumer.
 * @param modules - Module identifiers retained in the emitted chunk.
 */
function checkTapModules(modules: readonly string[]) {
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
async function measure(root: string, entry: string, source?: string) {
  const id = resolve(root, entry)
  const build = await rolldown({
    input: id,
    external: ['react', 'vue'],
    platform: 'neutral',
    plugins: [
      {
        name: 'workspace',
        resolveId(name) {
          if (name === id) {
            return id
          }

          if (name === 'one-touch') {
            return resolve(root, 'packages/one-touch/src/index.ts')
          }

          if (name.startsWith('one-touch/')) {
            return resolve(
              root,
              'packages/one-touch/src',
              `${name.slice('one-touch/'.length)}.ts`,
            )
          }

          if (name.startsWith('@one-touch/')) {
            const directory = packagePaths.get(name.slice('@one-touch/'.length))

            if (directory !== undefined) {
              return resolve(root, directory, 'src/index.ts')
            }
          }

          return null
        },
        load(name) {
          return name === id ? source : null
        },
      },
    ],
  })

  try {
    const { output } = await build.generate({
      format: 'esm',
      minify: true,
    })
    const [chunk] = output

    if (
      output.length !== 1
      || chunk.imports.some(name => !['react', 'vue'].includes(name))
      || chunk.dynamicImports.length
    ) {
      throw new Error('Expected one self-contained module')
    }

    if (source?.includes('usePluginGesture') === true) {
      checkTapModules(chunk.moduleIds)
    }

    return gzipSync(chunk.code, {
      level: 9,
    }).length
  } finally {
    await build.close()
  }
}

/**
 * Keep complete exports distinct from tree-shaken factory comparisons.
 * @param root - Repository checkout to measure.
 * @returns Entry names and gzip byte counts.
 */
async function sizes(root: string) {
  const result = new Map<string, Promise<number>>()

  for (const entry of ['index', 'core']) {
    result.set(entry, measure(root, `packages/one-touch/src/${entry}.ts`))
  }

  for (const list of [
    'Default',
    'Tap',
    'Pan',
    'Tap,Pan',
    'Pinch,Rotate',
    'Tap,LongPress,Pan,Swipe',
  ]) {
    const names = list.split(',').map(name => `create${name}`)
    const source =
      list === 'Default'
        ? "import {createGesture} from 'one-touch';export const make=()=>createGesture()"
        : `import {createManager} from 'one-touch/manager';import {${names.join(
            ',',
          )}} from 'one-touch/recognizers';export const make=()=>createManager({plugins:[${names
            .map(name => `${name}()`)
            .join(',')}]})`

    result.set(list, measure(root, 'measure.ts', source))
  }

  for (const framework of ['react', 'vue']) {
    const entry = `one-touch/${framework}`

    result.set(
      framework,
      measure(
        root,
        'measure.ts',
        `import {useGesture} from '${entry}';export const useDemo=onTap=>useGesture({onTap})`,
      ),
    )

    if (
      readFileSync(
        resolve(root, 'packages/one-touch/src', `${framework}.ts`),
        'utf8',
      ).includes('usePluginGesture')
    ) {
      result.set(
        `${framework}/Tap`,
        measure(
          root,
          'measure.ts',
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
  ['index', 12],
  ['core', 3],
])
/**
 * Optional base checkout supplied by CI.
 */
const base =
  process.argv[2] !== undefined ? await sizes(process.argv[2]) : undefined
/**
 * GitHub job summary and local report use the same byte counts.
 */
const rows = [
  '| Entry | gzip B | Base B | Delta B |',
  '| --- | ---: | ---: | ---: |',
]

for (const [entry, bytes] of await sizes('.')) {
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

console.log(rows.join('\n'))

if (process.env['GITHUB_STEP_SUMMARY'] !== undefined) {
  appendFileSync(process.env['GITHUB_STEP_SUMMARY'], `${rows.join('\n')}\n`)
}
