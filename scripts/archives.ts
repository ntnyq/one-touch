import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import {
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { packagePaths } from './packages.ts'

/**
 * Match pnpm's tarball names for scoped and aggregate packages.
 * @param name - Full registry package name.
 * @param version - Shared release version.
 * @returns File name relative to the packing directory.
 */
export function archiveName(name: string, version: string) {
  return `${name.replace('@', '').replace('/', '-')}-${version}.tgz`
}

/**
 * Identify the exact archive used for extraction and consumer checks.
 * @param file - Path to a packed npm archive.
 * @returns SHA-256 digest in the format accepted by sha256sum.
 */
export function archiveDigest(file: string) {
  return createHash('sha256').update(readFileSync(file)).digest('hex')
}

/**
 * Order workspace dependencies before their consumers and reject incomplete releases.
 * @param dependencies - Published package names and their workspace dependencies.
 * @returns A deterministic publication order.
 */
export function publicationOrder(
  dependencies: ReadonlyMap<string, readonly string[]>,
) {
  const pending = new Map(dependencies)
  const ordered = new Set<string>()

  while (pending.size) {
    const ready = Array.from(pending)
      .filter(([, names]) => names.every(name => ordered.has(name)))
      .map(([name]) => name)
      .toSorted()

    if (!ready.length) {
      throw new Error(
        `Missing or circular dependencies: ${[...pending.keys()].join(', ')}`,
      )
    }

    for (const name of ready) {
      pending.delete(name)
      ordered.add(name)
    }
  }

  return [...ordered]
}

/**
 * Move only the checked archives out of the consumer fixture. The checksum
 * file lists dependencies before their consumers for local inspection.
 * @param workspace - Isolated root whose packed tests and type checks passed.
 */
export function stageArchives(workspace: string) {
  const source = join(workspace, '.artifacts/release')
  const target = join(workspace, '.artifacts/tarballs')
  const graph = new Map<string, string[]>()
  const files = new Map<string, string>()

  for (const folder of packagePaths.keys()) {
    const name = folder === 'one-touch' ? folder : `@one-touch/${folder}`
    const path = join(source, 'node_modules', name, 'package.json')
    const pkg: unknown = JSON.parse(readFileSync(path, 'utf8'))

    assert.ok(
      pkg !== null
        && typeof pkg === 'object'
        && 'version' in pkg
        && typeof pkg.version === 'string',
    )
    const dependencies = 'dependencies' in pkg ? pkg.dependencies : {}

    assert.ok(dependencies !== null && typeof dependencies === 'object')
    graph.set(
      name,
      Object.keys(dependencies).filter(
        key => key.startsWith('@one-touch/') || key === 'one-touch',
      ),
    )
    files.set(name, archiveName(name, pkg.version))
  }

  const actual = readdirSync(source).filter(file => file.endsWith('.tgz'))

  assert.deepEqual(
    actual.toSorted(),
    [...files.values()].toSorted(),
    'Unexpected release archive set',
  )
  const order = publicationOrder(graph)

  const lines = order.map(name => {
    const file = files.get(name)

    assert.ok(file !== undefined)
    const digest = archiveDigest(join(source, file))

    assert.equal(
      digest,
      readFileSync(join(source, `${file}.sha256`), 'utf8'),
      file,
    )

    return `${digest}  ${file}\n`
  })

  mkdirSync(target)

  for (const file of actual) {
    renameSync(join(source, file), join(target, file))
  }

  writeFileSync(join(target, 'SHA256SUMS'), lines.join(''))
}
