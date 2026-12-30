import { readFileSync } from 'node:fs'
import { it, expect } from 'vitest'
import { packagePaths } from '../../../scripts/packages.ts'
import api from './release/api.json' with { type: 'json' }

const entries = Object.entries(api)
const packages = entries.filter(([name]) => !name.startsWith('one-touch/'))
const guides = entries.filter(
  ([name]) =>
    name.startsWith('one-touch')
    || name === '@one-touch/bindings'
    || name.startsWith('@one-touch/test-utils'),
)

for (const [prefix, readme] of [
  ['docs/', 'README.md'],
  ['docs/zh/', 'README.zh-CN.md'],
] as const) {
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
    `${readme} and ${prefix}packages list the public API of %s`,
    (name, { values, types }) => {
      const folder = name.replace('@one-touch/', '').replace(/\/.*$/, '')

      for (const file of [
        `${prefix}packages/${folder}.md`,
        `${packagePaths.get(folder)}/${readme}`,
      ]) {
        const content = readFileSync(file, 'utf8')

        for (const key of [...values, ...types]) {
          expect(content).toContain(`\`${key}\``)
        }
      }
    },
  )
}
