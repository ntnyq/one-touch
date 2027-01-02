import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { api } from '../packages/one-touch/tests/release/shared/api.ts'
import { getWorkspacePackageEntries } from '../scripts/packages.ts'

function extractCodeSpanNames(source: string) {
  return Array.from(source.matchAll(/`([^`]+)`/g), match => match[1]).toSorted()
}

function getEntryRowCells(section: string, entry: string) {
  const result = section
    .split('\n')
    .find(line => line.startsWith('|') && line.includes(`\`${entry}\``))

  expect(result).toBeDefined()

  return result!.split('|')
}

function assertExportList(
  section: string,
  expected: { values: string[]; types: string[] },
) {
  const rows = section.split('\n').filter(line => line.startsWith('- **'))
  const types = /^- \*\*(Types|类型)\*\*/

  expect(
    extractCodeSpanNames(rows.filter(line => types.test(line)).join('\n')),
  ).toStrictEqual(expected.types.toSorted())
  expect(
    extractCodeSpanNames(rows.filter(line => !types.test(line)).join('\n')),
  ).toStrictEqual(expected.values.toSorted())
}

const contracts = new Map(Object.entries(api))

const libraries = getWorkspacePackageEntries().filter(
  ({ folder }) => folder !== 'create',
)

it.each(['docs/packages/create.md', 'docs/zh/packages/create.md'])(
  'documents the executable in %s',
  path => {
    expect(readFileSync(path, 'utf8')).toContain('pnpm create @one-touch')
  },
)

for (const { folder: name, name: entry } of libraries) {
  for (const prefix of ['docs', 'docs/zh']) {
    const path = `${prefix}/packages/${name}.md`

    it(`matches published exports in ${path}`, () => {
      expect.hasAssertions()
      assertPackagePageExports(path, name, entry)
    })
  }
}

it.each(['docs/guide/api.md', 'docs/zh/guide/api.md'])(
  'checks runtime entry points in %s',
  path => {
    const source = readFileSync(path, 'utf8')

    const entries = Object.entries(api).filter(([key]) =>
      isApiOverviewEntry(key),
    )

    for (const [entry, expected] of entries) {
      expect(
        extractCodeSpanNames(getEntryRowCells(source, entry)[2]!),
      ).toStrictEqual(expected.values.toSorted())
    }
  },
)

function assertPackagePageExports(path: string, name: string, entry: string) {
  const section = readFileSync(path, 'utf8')
    .split(/^## (?:Root exports|Exports|根入口导出|导出)\s*$/m)[1]
    ?.split(/^## /m)[0]

  expect(section).toBeDefined()

  if (name === 'test-utils') {
    for (const [key, expected] of contracts) {
      if (!key.startsWith(entry)) {
        continue
      }

      const cells = getEntryRowCells(section!, key)

      assertExportTableRow(cells, expected)
    }

    return
  }

  assertExportList(section!, contracts.get(entry)!)
  const sub = contracts.get(`one-touch/${name}`)

  if (sub) {
    assertExportList(
      section!.split(/^(?:Only `@one-touch|以下成员仅由)/m)[0]!,
      sub,
    )
  }
}

function isApiOverviewEntry(key: string) {
  return (
    !key.startsWith('@')
    || key.startsWith('@one-touch/test-utils')
    || key === '@one-touch/bindings'
  )
}

function assertExportTableRow(
  cells: string[],
  expected: { values: string[]; types: string[] },
) {
  expect(extractCodeSpanNames(cells[2]!)).toStrictEqual(
    expected.values.toSorted(),
  )
  expect(extractCodeSpanNames(cells[3]!)).toStrictEqual(
    expected.types.toSorted(),
  )
}

it.each(['docs/guide/api.md', 'docs/zh/guide/api.md'])(
  'lists standalone-only exports in %s',
  path => {
    const source = readFileSync(path, 'utf8')
    const rows = source
      .split('\n')
      .filter(line => line.startsWith('- `@one-touch/'))
    const expected = getStandaloneOnlyExports()

    expect(rows.map(extractCodeSpanNames).toSorted()).toStrictEqual(
      expected.toSorted(),
    )
  },
)

function getStandaloneOnlyExports() {
  return Array.from(contracts).flatMap(([key, entry]) => {
    const sub = contracts.get(key.slice(1))
    const shared = new Set([...(sub?.types ?? []), ...(sub?.values ?? [])])
    const extra = [...entry.values, ...entry.types].filter(
      name => !shared.has(name),
    )

    return sub && extra.length ? [[key, ...extra].toSorted()] : []
  })
}

it.each(['docs', 'docs/zh'])(
  'documents separate plugin settings and manager controls in %s/develop/plugin-api.md',
  prefix => {
    const source = readFileSync(`${prefix}/develop/plugin-api.md`, 'utf8')

    expect(source).toContain('`options[name]`')
    expect(source).toContain('`options.tap.doubleTap`')
    expect(source).toContain('`options.rules`')
    expect(source).toContain('updateOptions({ pan: { threshold: 8 } })')
    expect(source).not.toContain('`plugin-callback-conflict`')
  },
)
