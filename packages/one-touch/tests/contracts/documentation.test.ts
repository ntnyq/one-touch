import { readFileSync } from 'node:fs'
import { it, expect } from 'vitest'
import { packagePaths } from '../../../../scripts/packages.ts'
import { api } from '../release/shared/api.ts'

const entries = Object.entries(api)
const packages = entries.filter(([name]) => !name.startsWith('one-touch/'))
const guides = entries.filter(
  ([name]) =>
    name.startsWith('one-touch')
    || name === '@one-touch/bindings'
    || name.startsWith('@one-touch/test-utils'),
)

for (const prefix of ['docs/', 'docs/zh/']) {
  const guide = readFileSync(`${prefix}guide/api.md`, 'utf8').split('\n')

  it.each(guides)(
    `${prefix}guide/api.md lists the runtime exports of %s`,
    (name, { values }) => {
      const row = guide.find(line => line.includes(`[\`${name}\`]`))
      const names = row
        ?.match(/`[^`]+`/g)
        ?.slice(1)
        .map(key => key.slice(1, -1))

      expect(names?.toSorted()).toStrictEqual(values)
    },
  )

  it.each(packages)(
    `${prefix}packages lists the public API of %s`,
    (name, { values, types }) => {
      const folder = name.replace('@one-touch/', '').replace(/\/.*$/, '')

      const content = readFileSync(`${prefix}packages/${folder}.md`, 'utf8')

      for (const key of [...values, ...types]) {
        expect(content).toContain(`\`${key}\``)
      }
    },
  )
}

for (const [name, directory] of [['root', '.'], ...packagePaths] as const) {
  const page =
    name === 'root' || name === 'one-touch'
      ? 'guide/playground'
      : `packages/${name}`

  const command =
    name === 'create' ? 'pnpm create @one-touch' : '```sh\npnpm add '

  it(`keeps bilingual README examples and navigation in sync for ${name}`, () => {
    const english = readReadme(`${directory}/README.md`)
    const chinese = readReadme(`${directory}/README.zh-CN.md`)
    const blocks = /^```[\s\S]*?^```$/gm

    expect(english).toContain('href="README.zh-CN.md"')
    expect(chinese).toContain('href="README.md"')
    expect(english).toContain(`https://one-touch.ntnyq.dev/${page}`)
    expect(chinese).toContain(`https://one-touch.ntnyq.dev/zh/${page}`)
    expect(english).toMatch(/^## Installation$[\s\S]*^## Usage$/m)
    expect(chinese).toMatch(/^## 安装$[\s\S]*^## 用法$/m)
    expect(english.split('\n## ').at(-1)).toMatch(/^License\n/)
    expect(chinese.split('\n## ').at(-1)).toMatch(/^许可证\n/)
    expect(english).toContain(command)
    expect(english.match(blocks)).toStrictEqual(chinese.match(blocks))
  })
}

function readReadme(path: string) {
  return readFileSync(path, 'utf8').replaceAll('\r\n', '\n')
}
