import { execFileSync } from 'node:child_process'
import { cpSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { expect, test } from 'vitest'
import { buildBenchmarkBundle } from '../../../../bench/bundle.ts'
import { DOM_CONSUMER_SOURCE } from '../../../../bench/domConsumer.ts'
import { getArchiveFileName } from '../../../../scripts/archives.ts'
import { assertRecord, readJsonRecord } from '../../../../scripts/json.ts'
import { readPackageManifest } from '../../../../scripts/packages.ts'
import { createTemporaryDirectory } from '../../../../tests/shared/temporaryDirectory.ts'
import manifest from '../../package.json' with { type: 'json' }
import { archives, root } from './shared/fixtures.ts'
import { linkFrameworkHosts } from './shared/hosts.ts'
import { getPackageSizeBytes } from './shared/size.ts'

const candidates = [
  'angular',
  'devtools',
  'react',
  'react-native',
  'react-native-reanimated',
  'solid',
  'svelte',
  'vue',
]

function packOptionalPeers(cwd: string) {
  const dir = join(cwd, 'package')

  cpSync(join(root, 'node_modules/one-touch'), dir, {
    recursive: true,
  })
  const pkg = readJsonRecord(join(dir, 'package.json'))
  const dependencies = pkg['dependencies']

  assertRecord(dependencies)
  const peers = pkg['peerDependencies']
  const meta = pkg['peerDependenciesMeta']

  assertRecord(peers)
  assertRecord(meta)

  for (const entry of candidates) {
    const name = `@one-touch/${entry}`

    expect(dependencies[name]).toBe(manifest.version)
    peers[name] = dependencies[name]
    meta[name] = {
      optional: true,
    }
    delete dependencies[name]
  }

  writeFileSync(join(dir, 'package.json'), JSON.stringify(pkg, null, 2))
  execFileSync('tar', ['-czf', 'optional.tgz', 'package'], {
    cwd,
    env: {
      ...process.env,
      COPYFILE_DISABLE: '1',
    },
  })

  return 'file:./optional.tgz'
}

function installAggregate(cwd: string, manager: string, optional: boolean) {
  const overrides = Object.fromEntries(
    archives
      .filter(
        ({ name }) =>
          name === 'one-touch'
          || Object.hasOwn(manifest.dependencies, name)
          || (!optional && name === '@one-touch/bindings'),
      )
      .map(({ name }) => [
        name,
        `file:${join(root, getArchiveFileName(name, manifest.version))}`,
      ]),
  )
  const entry = optional ? packOptionalPeers(cwd) : overrides['one-touch']

  delete overrides['one-touch']
  writeFileSync(
    join(cwd, 'package.json'),
    JSON.stringify({
      private: true,
      type: 'module',
      dependencies: {
        'one-touch': entry,
      },
      overrides,
    }),
  )

  if (manager === 'pnpm') {
    writeFileSync(
      join(cwd, 'pnpm-workspace.yaml'),
      JSON.stringify({
        overrides,
        nodeLinker: 'isolated',
        autoInstallPeers: false,
      }),
    )
  }

  execFileSync(
    manager,
    [
      'install',
      '--offline',
      '--ignore-scripts',
      ...(manager === 'npm'
        ? ['--no-audit', '--no-fund']
        : ['--no-frozen-lockfile']),
    ],
    {
      cwd,
      stdio: 'inherit',
    },
  )
}

function measureInstallation(dir: string) {
  const sizes = new Map<string, number>()

  function visit(path: string) {
    if (sizes.has(path)) {
      return
    }

    sizes.set(path, getPackageSizeBytes(path))
    const load = createRequire(join(path, 'package.json'))

    for (const name of Object.keys(readPackageManifest(path).dependencies)) {
      visit(dirname(load.resolve(`${name}/package.json`)))
    }
  }

  visit(dir)

  return {
    packages: sizes.size,
    bytes: [...sizes.values()].reduce((a, b) => a + b, 0),
  }
}

async function checkAggregate(manager: string, optional: boolean) {
  const { path: cwd, cleanup } = createTemporaryDirectory(
    'one-touch-dependencies-',
  )

  try {
    installAggregate(cwd, manager, optional)
    const load = createRequire(join(cwd, 'package.json'))
    const dir = dirname(load.resolve('one-touch/package.json'))
    const pkg = readPackageManifest(dir)
    const direct = Object.keys(pkg.dependencies).length
    const size = measureInstallation(dir)

    console.log(manager, {
      optional,
      direct,
      ...size,
    })
    expect(direct).toBe(optional ? 17 : 25)
    expect(size.packages).toBe(optional ? 18 : 27)
    const consumer = join(cwd, 'consumer.mts')

    writeFileSync(consumer, DOM_CONSUMER_SOURCE)
    const compiler = optional
      ? undefined
      : linkFrameworkHosts(join(cwd, 'node_modules'))
    const checks = candidates.map(entry => {
      const name = `@one-touch/${entry}`

      if (optional) {
        return `await assert.rejects(import('one-touch/${entry}'),error=>error.code==='ERR_MODULE_NOT_FOUND' && error.message.includes('${name}'))`
      }

      const path = dirname(
        createRequire(join(dir, 'package.json')).resolve(
          `${name}/package.json`,
        ),
      )
      const count = Object.keys(readPackageManifest(path).dependencies).length
      const stats = measureInstallation(path)

      console.log(name, {
        direct: count,
        transitive: stats.packages - count - 1,
        ...stats,
      })

      return `await import('one-touch/${entry}')`
    })

    execFileSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        `
        import assert from 'node:assert/strict'
        import './consumer.mts'
        import {createGesture} from 'one-touch'
        createGesture().destroy()
        ${compiler === undefined ? '' : `await import('${compiler}')`}
        ${checks.join('\n')}
      `,
      ],
      {
        cwd,
        stdio: 'inherit',
      },
    )
    const files = ['consumer.mts']

    if (!optional) {
      writeFileSync(
        join(cwd, 'bindings.mts'),
        candidates
          .map(
            entry =>
              `export * as ${entry.replaceAll('-', '_')} from 'one-touch/${entry}'`,
          )
          .join('\n'),
      )
      files.push('bindings.mts')
    }

    writeFileSync(
      join(cwd, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          module: 'NodeNext',
          target: 'ES2023',
          strict: true,
          skipLibCheck: false,
          noEmit: true,
          types: [],
          lib: optional ? ['ES2023'] : ['ES2023', 'DOM'],
        },
        files,
      }),
    )
    execFileSync(resolve('node_modules/.bin/tsc'), [], {
      cwd,
      stdio: 'inherit',
    })
    const chunk = await buildBenchmarkBundle(consumer)

    expect(chunk.moduleIds.join('\n')).not.toMatch(
      /@one-touch\/(bindings|devtools|react|angular|solid|svelte|vue)/,
    )

    return {
      code: chunk.code,
      bytes: size.bytes,
    }
  } finally {
    cleanup()
  }
}

test.each(['npm', 'pnpm'])(
  'compares direct dependencies and optional peers with %s',
  async manager => {
    const current = await checkAggregate(manager, false)
    const optional = await checkAggregate(manager, true)

    expect(optional.code).toBe(current.code)
    expect(optional.bytes).toBeLessThan(current.bytes)
  },
)
