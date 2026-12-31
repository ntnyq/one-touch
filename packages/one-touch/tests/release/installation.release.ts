import { execFileSync } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { archiveName } from '../../../../scripts/archives.ts'
import manifest from '../../package.json' with { type: 'json' }
import { archives, root } from './fixtures.ts'

function install(entry: string, consumer: string) {
  const cwd = mkdtempSync(join(tmpdir(), 'one-touch-'))

  try {
    const overrides = Object.fromEntries(
      archives.map(({ name }) => {
        const file = archiveName(name, manifest.version)

        copyFileSync(join(root, file), join(cwd, file))

        return [name, `file:./${file}`]
      }),
    )

    writeFileSync(
      join(cwd, 'package.json'),
      JSON.stringify({
        private: true,
        dependencies: {
          [entry]: manifest.version,
        },
      }),
    )
    writeFileSync(
      join(cwd, 'pnpm-workspace.yaml'),
      JSON.stringify({
        overrides,
        nodeLinker: 'hoisted',
        autoInstallPeers: false,
      }),
    )
    execFileSync(
      'pnpm',
      ['install', '--offline', '--ignore-scripts', '--no-frozen-lockfile'],
      {
        cwd,
      },
    )
    writeFileSync(join(cwd, 'consumer.cjs'), consumer)
    execFileSync(process.execPath, ['consumer.cjs'], {
      cwd,
    })

    if (
      entry === 'one-touch'
      && process.allowedNodeEnvironmentFlags.has(
        '--no-experimental-require-module',
      )
    ) {
      execFileSync(
        process.execPath,
        [
          '--no-experimental-require-module',
          '-e',
          `
        const assert = require('node:assert/strict')
        assert.throws(() => require('one-touch'), {code: 'ERR_REQUIRE_ESM'})
        import('one-touch').then(module => module.createGesture().destroy())
      `,
        ],
        {
          cwd,
        },
      )
    }

    const names = archives
      .map(({ name }) => name)
      .filter(name =>
        existsSync(join(cwd, 'node_modules', name, 'package.json')),
      )
    const bytes = names.reduce(
      (total, name) => total + packageBytes(join(cwd, 'node_modules', name)),
      0,
    )

    console.log(entry, names.length, 'packages', bytes, 'bytes')

    return names
  } finally {
    rmSync(cwd, {
      recursive: true,
      force: true,
    })
  }
}

test('loads the preset and optional tools from an isolated CommonJS consumer', () => {
  const names = install(
    'one-touch',
    `
    const assert = require('node:assert/strict')
    const gesture = require('one-touch').createGesture()
    const handlers = require('one-touch/miniprogram').createTouchHandlers(gesture)
    const point = { identifier: 1, clientX: 10, clientY: 5 }
    assert.equal(handlers.onTouchStart({ timeStamp: 0, touches: [point], changedTouches: [point] }).center.x, 10)
    gesture.destroy()
    assert.equal(typeof require('one-touch/devtools').createRecorder, 'function')
    import('one-touch').then(module => assert.equal(module.createGesture, require('one-touch').createGesture))
  `,
  )

  expect(names).toContain('@one-touch/devtools')
  expect(names).not.toContain('@one-touch/test-utils')
})

test('installs the scoped core without framework or debugging dependencies', () => {
  const names = install(
    '@one-touch/core',
    "require('@one-touch/core').createSession().destroy()",
  )

  expect(names.toSorted()).toStrictEqual(['@one-touch/core', '@one-touch/math'])
})

test('uses the same preset without the aggregate platform dependencies', () => {
  const names = install(
    '@one-touch/recognizers',
    "require('@one-touch/recognizers').createBasicGesture().destroy()",
  )

  expect(names.toSorted()).toStrictEqual([
    '@one-touch/core',
    '@one-touch/manager',
    '@one-touch/math',
    '@one-touch/plugin',
    '@one-touch/recognizers',
  ])
})

function packageBytes(dir: string) {
  let bytes = 0

  for (const file of readdirSync(dir, {
    recursive: true,
    encoding: 'utf8',
  })) {
    const stat = statSync(join(dir, file))

    if (stat.isFile()) {
      bytes += stat.size
    }
  }

  return bytes
}
