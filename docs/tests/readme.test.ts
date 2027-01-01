import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createMarkdownRenderer } from 'vitepress'
import { expect, it } from 'vitest'
import {
  getWorkspacePackageEntries,
  packagePaths,
} from '../../scripts/packages.ts'

const site = 'https://one-touch.ntnyq.dev/'
const renderer = await createMarkdownRenderer(resolve('docs'), {
  highlight: () => '',
})
const headings = new Map<string, string[]>()

function headingIds(file: string) {
  if (!headings.has(file)) {
    const tokens = renderer.parse(readFileSync(file, 'utf8'), {
      path: resolve(file),
      relativePath: file.slice('docs/'.length),
    })

    headings.set(
      file,
      tokens
        .filter(token => token.type === 'heading_open')
        .map(token => token.attrGet('id')!),
    )
  }

  return headings.get(file)!
}

function checkTarget(href: string, prefix: string) {
  expect(href).toMatch(/^https:\/\/one-touch\.ntnyq\.dev\//)
  expect(href.startsWith(`${site}zh/`)).toBe(prefix === 'zh/')
  const [route = '', fragment] = href
    .slice(site.length + prefix.length)
    .split('#')
  const file = `docs/${prefix}${route === '' ? 'index' : route}.md`
  const ids = headingIds(file)

  if (fragment === undefined) {
    return route
  }

  const id = decodeURIComponent(fragment)

  expect(ids).toContain(id)

  return `${route}#${ids.indexOf(id)}`
}

function firstColumn(source: string, heading = '') {
  const text = source.replaceAll('\r\n', '\n')
  const section =
    heading === ''
      ? text
      : (text.split(`## ${heading}\n`)[1]?.split(/^## /m)[0] ?? '')
  const table = section
    .trim()
    .split('\n\n')
    .find(block => block.startsWith('|'))

  expect(table).toBeDefined()

  return table!
    .trim()
    .split('\n')
    .slice(2)
    .map(row => row.split('|')[1]!.trim())
}

function links(cell: string) {
  const pattern = /\[([^\]]+)\]\(([^)]+)\)/g
  const matches = Array.from(cell.matchAll(pattern), match => ({
    name: match[1]!,
    href: match[2]!,
  }))

  expect(matches.length).toBeGreaterThan(0)
  expect(cell.replace(pattern, '')).toMatch(/^[、,\s]*$/)

  return matches
}

function byName(a: { name: string }, b: { name: string }) {
  return a.name.localeCompare(b.name)
}

function platformEntries(prefix: string) {
  const guide = readFileSync(`docs/${prefix}develop/compatibility.md`, 'utf8')
  const base = `${site}${prefix}develop/compatibility`

  return firstColumn(guide).map(cell => {
    const items = links(cell)

    expect(items).toHaveLength(1)
    const { name, href } = items[0]!

    return {
      name,
      href: decodeURI(new URL(href.replace(/\.md(?=#|$)/, ''), base).href),
    }
  })
}

const adapters = Array.from(packagePaths).filter(
  ([name, path]) =>
    name !== 'bindings'
    && /^packages[\\/](platforms|integrations)[\\/]/.test(path),
)

const locales = [
  ['README.md', '', 'Packages', 'Platform support'],
  ['README.zh-CN.md', 'zh/', '包列表', '平台支持矩阵'],
] as const

for (const [file, prefix, packages, platforms] of locales) {
  const readme = readFileSync(file, 'utf8')
  const base = `${site}${prefix}`

  it(`${file} links each published package exactly once`, () => {
    const expected = getWorkspacePackageEntries().map(
      ({ name, folder }) => `[\`${name}\`](${base}packages/${folder})`,
    )

    expect(firstColumn(readme, packages).toSorted()).toStrictEqual(
      expected.toSorted(),
    )
  })

  it(`${file} matches the platform names and links in the compatibility matrix`, () => {
    const actual = firstColumn(readme, platforms).flatMap(links)
    const expected = platformEntries(prefix)

    expect(new Set(expected.map(entry => entry.name)).size).toBe(
      expected.length,
    )
    expect(actual.toSorted(byName)).toStrictEqual(expected.toSorted(byName))
    expect(readme).toContain(`](${base}develop/compatibility)`)
  })

  it(`${file} covers every platform and framework adapter`, () => {
    const targets = firstColumn(readme, platforms)
      .flatMap(links)
      .map(({ href }) => href.split('#')[0])

    expect(targets).toStrictEqual(
      expect.arrayContaining(
        adapters.map(([name]) => `${base}packages/${name}`),
      ),
    )
  })
}

function documentationLinks([
  file,
  prefix,
  ,
  platforms,
]: (typeof locales)[number]) {
  const source = readFileSync(file, 'utf8')
  const targets = source.matchAll(
    /(?:\]\(|href=")(https:\/\/one-touch\.ntnyq\.dev\/[^"\s)]*)/g,
  )

  const groups = firstColumn(source, platforms).map(cell =>
    links(cell)
      .map(({ href }) => checkTarget(href, prefix))
      .toSorted()
      .join(' '),
  )

  return {
    groups: groups.toSorted(),
    links: Array.from(targets, match =>
      checkTarget(match[1]!, prefix),
    ).toSorted(),
  }
}

it('keeps localized documentation pages and section links in sync', () => {
  expect(documentationLinks(locales[0])).toStrictEqual(
    documentationLinks(locales[1]),
  )
})
