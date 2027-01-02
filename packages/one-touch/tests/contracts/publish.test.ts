import { expect, it } from 'vitest'
import {
  getPublishedPackageName,
  getWorkspacePackageEntries,
  readPackageManifest,
} from '../../../../scripts/packages.ts'
import aggregate from '../../package.json' with { type: 'json' }

const subpaths = Object.keys(aggregate.exports).filter(
  key => key !== '.' && key !== './package.json',
)

it('declares each aggregate subpath as a runtime dependency', () => {
  expect(Object.keys(aggregate.dependencies).toSorted()).toStrictEqual(
    subpaths.map(key => getPublishedPackageName(key.slice(2))).toSorted(),
  )
})

for (const {
  folder: name,
  directory,
  name: packageName,
} of getWorkspacePackageEntries()) {
  const pkg = readPackageManifest(directory)
  const entry = {
    '.': {
      types: './dist/index.d.ts',
      default: './dist/index.js',
    },
  }
  const scripts =
    name === 'angular'
      ? {
          build: 'ngc -p tsconfig.lib.json && tsdown',
          dev: 'ngc -p tsconfig.lib.json && run-p dev:angular dev:bundle',
          'dev:angular': 'ngc -p tsconfig.lib.json --watch',
          'dev:bundle': 'tsdown --watch',
        }
      : {
          build: 'tsdown',
          dev: 'tsdown --watch',
        }
  const config =
    name === 'create'
      ? {
          bin: {
            'create-one-touch': './dist/cli.js',
          },
          files: expect.arrayContaining(['templates/plugin']) as unknown,
        }
      : name === aggregate.name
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
      name: packageName,
      version: aggregate.version,
      type: 'module',
      sideEffects: false,
      license: 'MIT',
      author: aggregate.author,
      homepage: 'https://one-touch.ntnyq.dev',
      bugs: {
        url: 'https://github.com/ntnyq/one-touch/issues',
      },
      repository: {
        type: 'git',
        url: 'git+https://github.com/ntnyq/one-touch.git',
        directory: directory.replaceAll('\\', '/'),
      },
      scripts: {
        ...scripts,
        prepack: 'pnpm run build',
      },
      files: expect.arrayContaining(['dist', 'README.zh-CN.md']) as unknown,
      publishConfig: {
        access: 'public',
      },
    })
    expect(pkg).toMatchObject(config)
  })
}
