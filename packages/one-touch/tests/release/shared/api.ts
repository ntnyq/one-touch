import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseSync } from 'rolldown/utils'
import { getWorkspacePackageEntries } from '../../../../../scripts/packages.ts'

export function readExportNames(file: string) {
  const result = parseSync(file, readFileSync(file, 'utf8'))

  assert.deepEqual(result.errors, [], file)

  const names = result.module.staticExports.flatMap(statement =>
    statement.entries.map(({ exportName }) => {
      assert.ok(exportName.name !== null, file)

      return exportName.name
    }),
  )

  return [...new Set(names)].toSorted()
}

export const api = Object.fromEntries(
  getWorkspacePackageEntries().flatMap(({ name, directory }) => {
    const snapshots = join(directory, '__snapshots__/tsnapi')

    const runtime = globSync('*.snapshot.js', {
      cwd: snapshots,
    })
    const declarations = globSync('*.snapshot.d.ts', {
      cwd: snapshots,
    })

    assert.deepEqual(
      declarations.toSorted(),
      runtime.map(file => file.replace(/\.js$/, '.d.ts')).toSorted(),
      `${name} snapshot pairs`,
    )

    // Executables have snapshots but no importable API.
    if (name === '@one-touch/create') {
      assert.deepEqual(runtime, ['cli.snapshot.js'])

      return []
    }

    return runtime.map(file => {
      const stem = file.slice(0, -'.snapshot.js'.length)
      const subpath = stem.replace(
        /[A-Z]/g,
        letter => `-${letter.toLowerCase()}`,
      )
      const entry = subpath === 'index' ? name : `${name}/${subpath}`
      const values = readExportNames(join(snapshots, file))
      const types = readExportNames(
        join(snapshots, `${stem}.snapshot.d.ts`),
      ).filter(key => !values.includes(key))

      return [
        entry,
        {
          values,
          types,
        },
      ] as const
    })
  }),
)
