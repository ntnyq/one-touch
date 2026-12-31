import { spawnSync } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import aggregate from '../packages/one-touch/package.json' with { type: 'json' }
import {
  archiveName,
  archiveDigest,
  publicationOrder,
  stageArchives,
} from '../scripts/archives.ts'
import { packagePaths } from '../scripts/packages.ts'

function registryName(folder: string) {
  return folder === 'one-touch' ? folder : `@one-touch/${folder}`
}

test.each(['typo', 'test:unknown', 'constructor'])(
  'rejects %s before starting a workspace',
  task => {
    const result = spawnSync(process.execPath, ['scripts/run.ts', task], {
      encoding: 'utf8',
    })

    expect(result.status).toBe(1)
    expect(result.stderr).toContain(`Unknown task: ${task}`)
    expect(result.stdout).not.toContain('Workspace:')
  },
)

test('prevents filtered checks from producing release archives', () => {
  const result = spawnSync(
    process.execPath,
    ['scripts/run.ts', 'release:pack', '-t', 'partial'],
    {
      encoding: 'utf8',
    },
  )

  expect(result.status).toBe(1)
  expect(result.stderr).toContain('full package checks')
  expect(result.stdout).not.toContain('Workspace:')
})

test('orders shared dependencies once before their consumers', () => {
  expect(
    publicationOrder(
      new Map([
        ['one-touch', ['@one-touch/core', '@one-touch/dom']],
        ['@one-touch/dom', ['@one-touch/core']],
        ['@one-touch/core', []],
      ]),
    ),
  ).toStrictEqual(['@one-touch/core', '@one-touch/dom', 'one-touch'])
  expect(archiveName('@one-touch/core', '1.2.3-beta.1')).toBe(
    'one-touch-core-1.2.3-beta.1.tgz',
  )
  expect(archiveName('one-touch', '1.2.3')).toBe('one-touch-1.2.3.tgz')
})

test('rejects a missing or cyclic workspace dependency', () => {
  expect(() => publicationOrder(new Map([['a', ['b']]]))).toThrow(
    'Missing or circular',
  )
  expect(() =>
    publicationOrder(
      new Map([
        ['a', ['b']],
        ['b', ['a']],
      ]),
    ),
  ).toThrow('Missing or circular')
})

test('stages only the complete set of unchanged archives in dependency order', ({
  onTestFinished,
}) => {
  const workspace = mkdtempSync(join(tmpdir(), 'one-touch-archives-'))
  const source = join(workspace, '.artifacts/release')
  const target = join(workspace, '.artifacts/tarballs')
  const hashes = new Map<string, string>()

  onTestFinished(() =>
    rmSync(workspace, {
      recursive: true,
      force: true,
    }),
  )

  for (const [folder, directory] of packagePaths) {
    const name = registryName(folder)
    const dest = join(source, 'node_modules', name)

    mkdirSync(dest, {
      recursive: true,
    })
    copyFileSync(join(directory, 'package.json'), join(dest, 'package.json'))
    const file = archiveName(name, aggregate.version)
    const path = join(source, file)

    writeFileSync(path, name)
    const digest = archiveDigest(path)

    hashes.set(file, digest)
    writeFileSync(`${path}.sha256`, digest)
  }

  const extra = join(source, 'stale.tgz')

  writeFileSync(extra, 'extra')
  expect(() => stageArchives(workspace)).toThrow(
    'Unexpected release archive set',
  )
  rmSync(extra)
  const aggregateFile = archiveName('one-touch', aggregate.version)
  const file = join(source, aggregateFile)

  writeFileSync(file, 'changed')
  expect(() => stageArchives(workspace)).toThrow(aggregateFile)
  expect(existsSync(target)).toBe(false)
  writeFileSync(file, 'one-touch')
  stageArchives(workspace)
  const lines = readFileSync(join(target, 'SHA256SUMS'), 'utf8')
    .trim()
    .split('\n')

  expect(lines).toHaveLength(hashes.size)

  for (const [archive, digest] of hashes) {
    expect(lines).toContain(`${digest}  ${archive}`)
    expect(archiveDigest(join(target, archive))).toBe(digest)
  }

  expect(lines.at(-1)).toContain(archiveName('one-touch', aggregate.version))
})
