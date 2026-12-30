import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { packagePaths } from '../../../scripts/packages.ts'
import aggregate from '../package.json' with { type: 'json' }

const subpaths = Object.keys(aggregate.exports).filter(
  key => key !== '.' && key !== './package.json',
)

it('declares each aggregate subpath as a runtime dependency', () => {
  expect(Object.keys(aggregate.dependencies).toSorted()).toStrictEqual(
    subpaths.map(key => key.replace('.', '@one-touch')).toSorted(),
  )
})

for (const [name, directory] of packagePaths) {
  const path = `${directory}/package.json`
  const pkg: unknown = JSON.parse(readFileSync(path, 'utf8'))
  const entry = {
    '.': {
      types: './dist/index.d.ts',
      default: './dist/index.js',
    },
  }
  const config =
    name === aggregate.name
      ? {
          exports: entry,
        }
      : {
          publishConfig: {
            exports: entry,
          },
        }

  it(`publishes ${name} with compiled entry points`, () => {
    expect(pkg).not.toHaveProperty('private', true)
    expect(pkg).toMatchObject({
      version: aggregate.version,
      files: expect.arrayContaining(['dist']) as unknown,
      publishConfig: {
        access: 'public',
      },
    })
    expect(pkg).toMatchObject(config)
  })
}
