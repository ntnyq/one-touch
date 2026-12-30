import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import api from '../packages/one-touch/tests/release/api.json'
import { packagePaths } from './packages.ts'

function names(source: string) {
  return Array.from(source.matchAll(/`([^`]+)`/g), match => match[1]).toSorted()
}

function row(section: string, entry: string) {
  const result = section
    .split('\n')
    .find(line => line.startsWith('|') && line.includes(`\`${entry}\``))

  expect(result).toBeDefined()

  return result!.split('|')
}

function checkList(
  section: string,
  expected: { values: string[]; types: string[] },
) {
  const rows = section.split('\n').filter(line => line.startsWith('- **'))
  const types = /^- \*\*(Types|类型)\*\*/

  expect(names(rows.filter(line => types.test(line)).join('\n'))).toStrictEqual(
    expected.types.toSorted(),
  )
  expect(
    names(rows.filter(line => !types.test(line)).join('\n')),
  ).toStrictEqual(expected.values.toSorted())
}

const contracts = new Map(Object.entries(api))

for (const [name, dir] of packagePaths) {
  const entry = name === 'one-touch' ? name : `@one-touch/${name}`

  for (const [prefix, suffix] of [
    ['docs', ''],
    ['docs/zh', '.zh-CN'],
  ] as const) {
    for (const path of [
      `${dir}/README${suffix}.md`,
      `${prefix}/packages/${name}.md`,
    ]) {
      it(`matches published exports in ${path}`, () => {
        expect.hasAssertions()
        checkPage(path, name, entry)
      })
    }
  }
}

it.each(['docs/guide/api.md', 'docs/zh/guide/api.md'])(
  'checks runtime entry points in %s',
  path => {
    const source = readFileSync(path, 'utf8')

    const entries = Object.entries(api).filter(([key]) => overview(key))

    for (const [entry, expected] of entries) {
      expect(names(row(source, entry)[2]!)).toStrictEqual(
        expected.values.toSorted(),
      )
    }
  },
)

function checkPage(path: string, name: string, entry: string) {
  const section = readFileSync(path, 'utf8')
    .split(/^## (?:Root exports|Exports|根入口导出|导出)\s*$/m)[1]
    ?.split(/^## /m)[0]

  expect(section).toBeDefined()

  if (name === 'test-utils') {
    for (const [key, expected] of contracts) {
      if (!key.startsWith(entry)) {
        continue
      }

      const cells = row(section!, key)

      checkCells(cells, expected)
    }

    return
  }

  checkList(section!, contracts.get(entry)!)
  const sub = contracts.get(`one-touch/${name}`)

  if (sub) {
    checkList(section!.split(/^(?:Only `@one-touch|以下成员仅由)/m)[0]!, sub)
  }
}

function overview(key: string) {
  return (
    !key.startsWith('@')
    || key.startsWith('@one-touch/test-utils')
    || key === '@one-touch/bindings'
  )
}

function checkCells(
  cells: string[],
  expected: { values: string[]; types: string[] },
) {
  expect(names(cells[2]!)).toStrictEqual(expected.values.toSorted())
  expect(names(cells[3]!)).toStrictEqual(expected.types.toSorted())
}

it.each(['docs/guide/api.md', 'docs/zh/guide/api.md'])(
  'lists standalone-only exports in %s',
  path => {
    const source = readFileSync(path, 'utf8')
    const rows = source
      .split('\n')
      .filter(line => line.startsWith('- `@one-touch/'))
    const expected = standaloneExports()

    expect(rows.map(names).toSorted()).toStrictEqual(expected.toSorted())
  },
)

function standaloneExports() {
  return Array.from(contracts).flatMap(([key, entry]) => {
    const sub = contracts.get(key.slice(1))
    const shared = new Set([...(sub?.types ?? []), ...(sub?.values ?? [])])
    const extra = [...entry.values, ...entry.types].filter(
      name => !shared.has(name),
    )

    return sub && extra.length ? [[key, ...extra].toSorted()] : []
  })
}
