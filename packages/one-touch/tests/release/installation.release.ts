import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  copyFileSync,
  cpSync,
  mkdirSync,
  existsSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { expect, test } from 'vitest'
import { getArchiveFileName } from '../../../../scripts/archives.ts'
import { readJsonRecord, assertRecord } from '../../../../scripts/json.ts'
import { createTemporaryDirectory } from '../../../../tests/shared/temporaryDirectory.ts'
import manifest from '../../package.json' with { type: 'json' }
import { archives, root } from './shared/fixtures.ts'

function installArchives(cwd: string, nodeLinker = 'hoisted') {
  const overrides = Object.fromEntries(
    archives.map(({ name }) => {
      const file = getArchiveFileName(name, manifest.version)

      copyFileSync(join(root, file), join(cwd, file))

      return [name, `file:./${file}`]
    }),
  )

  writeFileSync(
    join(cwd, 'pnpm-workspace.yaml'),
    JSON.stringify({
      overrides,
      nodeLinker,
      autoInstallPeers: false,
    }),
  )
  // The plugin fixtures resolve TypeScript outside the workspace lockfile.
  const cacheMode = nodeLinker === 'isolated' ? '--prefer-offline' : '--offline'

  execFileSync(
    'pnpm',
    ['install', cacheMode, '--ignore-scripts', '--no-frozen-lockfile'],
    {
      cwd,
    },
  )
}

function installAndRunConsumer(entry: string, consumer: string) {
  const { path: cwd, cleanup } = createTemporaryDirectory('one-touch-')

  try {
    writeFileSync(
      join(cwd, 'package.json'),
      JSON.stringify({
        private: true,
        dependencies: {
          [entry]: manifest.version,
        },
      }),
    )
    installArchives(cwd)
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
      (total, name) =>
        total + getPackageSizeBytes(join(cwd, 'node_modules', name)),
      0,
    )

    console.log(entry, names.length, 'packages', bytes, 'bytes')

    return names
  } finally {
    cleanup()
  }
}

test('loads the preset and optional tools from an isolated CommonJS consumer', () => {
  const names = installAndRunConsumer(
    'one-touch',
    `
    const assert = require('node:assert/strict')
    const events = []
    const gesture = require('one-touch').createGesture({
      onTap: () => events.push('tap'),
      onPanStart: () => events.push('start'),
      onPanCancel: () => events.push('cancel'),
    })
    const handlers = require('one-touch/miniprogram').createTouchHandlers(gesture)
    const point = { identifier: 1, clientX: 10, clientY: 5 }
    assert.equal(handlers.onTouchStart({ timeStamp: 0, touches: [point], changedTouches: [point] }).center.x, 10)
    const moved = { ...point, clientX: 18 }
    handlers.onTouchMove({ timeStamp: 20, touches: [moved], changedTouches: [moved] })
    handlers.onTouchCancel({ timeStamp: 30, touches: [], changedTouches: [moved] })
    assert.deepEqual(events, ['start', 'cancel'])
    handlers.onTouchStart({ timeStamp: 40, touches: [point], changedTouches: [point] })
    handlers.onTouchEnd({ timeStamp: 60, touches: [], changedTouches: [point] })
    assert.deepEqual(events, ['start', 'cancel', 'tap'])
    gesture.destroy()
    assert.equal(typeof require('one-touch/devtools').createRecorder, 'function')
    import('one-touch').then(module => assert.equal(module.createGesture, require('one-touch').createGesture))
  `,
  )

  expect(names).toContain('@one-touch/devtools')
  expect(names).not.toContain('@one-touch/test-utils')
})

test('installs the scoped core without framework or debugging dependencies', () => {
  const names = installAndRunConsumer(
    '@one-touch/core',
    "require('@one-touch/core').createSession().destroy()",
  )

  expect(names.toSorted()).toStrictEqual(['@one-touch/core', '@one-touch/math'])
})

test('uses the same preset without the aggregate platform dependencies', () => {
  const names = installAndRunConsumer(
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

function getPackageSizeBytes(dir: string) {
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

test('registers native WeChat components from a standalone installation', () => {
  const names = installAndRunConsumer(
    '@one-touch/wechat',
    `
    const assert = require('node:assert/strict')
    const fs = require('node:fs')
    const path = require('node:path')
    const vm = require('node:vm')
    const manifest = require.resolve('@one-touch/wechat/package.json')
    const dir = path.join(path.dirname(manifest), require(manifest).miniprogram)
    const registered = []
    const context = vm.createContext({
      Behavior: options => options,
      Component: options => registered.push(options),
      require: load,
    })
    function load(file) {
      const source = fs.readFileSync(path.join(dir, file), 'utf8')
      const module = { exports: {} }
      vm.runInContext(\`(function(module, exports){\${source}\\n})\`, context)(module, module.exports)
      return module.exports
    }
    for (const name of ['gesture', 'draggable', 'transform']) {
      assert.equal(require(path.join(dir, \`\${name}.json\`)).component, true)
      const template = fs.readFileSync(path.join(dir, \`\${name}.wxml\`), 'utf8')
      assert.match(template, /<slot/)
      load(\`\${name}.js\`)
      const component = registered.at(-1)
      if (name === 'gesture') {
        assert.equal(typeof component.behaviors[0].methods.replay, 'function')
        assert.equal(typeof component.behaviors[0].methods.otTouchStart, 'function')
      } else {
        assert.equal(component.data.dragOnly, name === 'draggable')
        assert.equal(typeof load('engine.js').advance, 'function')
        assert.equal(typeof load('engine.js').sample, 'function')
        for (const method of ['getState', 'getTransform', 'setTransform', 'animateTo', 'stop', 'cancel', 'reset', 'enable', 'disable', 'replay', 'replayPan', 'replayScenario', 'startProfile', 'stopProfile']) {
          assert.equal(typeof component.methods[method], 'function', method)
        }
        assert.equal(typeof component.methods.settleTransform, 'function')
        assert.equal(typeof component.methods.releaseTransform, 'function')
        assert.equal(typeof component.methods.commitTransform, 'function')
        assert.ok(template.includes('./transform.wxs'))
      }
    }
    assert.equal(load('index.js').isTransformInstance({...registered.at(-1).methods,data:registered.at(-1).data}),true)
    load('gesture-group.js')
    assert.equal(typeof registered.at(-1).methods.replay,'function')
    assert.equal(registered.at(-1).relations['./transform'].type,'descendant')
    load('scroll-coordinator.js')
    assert.equal(registered.length, 5)
    assert.equal(typeof registered.at(-1).methods.consume, 'function')
    assert.match(fs.readFileSync(path.join(dir, 'scroll-coordinator.wxml'), 'utf8'), /<scroll-view/)
    assert.equal(typeof load('index.js').createGestureBehavior, 'function')
    assert.ok(fs.existsSync(path.join(dir, 'transform.wxs')))
    for(const [name,method] of Object.entries({'image-preview':'finishSwipe',carousel:'changePage','bottom-sheet':'commitSheet','swipe-cell':'commitCell'})){
      const config=require(path.join(dir,\`\${name}.json\`))
      assert.equal(config.component,true)
      for(const child of Object.values(config.usingComponents)){
        assert.ok(fs.existsSync(path.join(dir,\`\${child}.js\`)))
      }
      load(\`\${name}.js\`)
      assert.equal(typeof registered.at(-1).methods[method],'function')
    }
  `,
  )

  expect(names).not.toContain('one-touch')
})

function runPackageCommand(cwd: string, ...args: string[]) {
  execFileSync('pnpm', args, {
    cwd,
    stdio: 'inherit',
  })
}

test('builds the external plugin and checks its tarball in an independent consumer', () => {
  const { path, cleanup } = createTemporaryDirectory('one-touch-plugin-')
  const author = join(path, 'author')
  const consumer = join(path, 'consumer')

  try {
    const cli = join(root, 'node_modules/@one-touch/create/dist/cli.js')

    execFileSync(
      process.execPath,
      [
        '--import',
        pathToFileURL(resolve('tests/shared/mockRegistry.ts')).href,
        cli,
        author,
        '--template',
        'plugin',
      ],
      {
        env: {
          ...process.env,
          npm_config_registry: 'https://error.invalid/',
        },
      },
    )
    const template = readJsonRecord(join(author, 'package.json'))
    const { name, version, scripts, devDependencies, peerDependencies } =
      template

    assertRecord(devDependencies)
    assertRecord(peerDependencies)
    assertRecord(scripts)
    assert.ok(typeof name === 'string')
    assert.ok(typeof version === 'string')
    expect(name).toBe('author')

    for (const key of ['@one-touch/manager', '@one-touch/plugin']) {
      expect(devDependencies[key]).toBe(manifest.version)
      expect(peerDependencies[key]).toBe(manifest.version)
    }

    expect(devDependencies['@one-touch/test-utils']).toBe(manifest.version)

    for (const key of ['@types/node', 'typescript', 'vite', 'vitest']) {
      const tool = readJsonRecord(join('node_modules', key, 'package.json'))

      assert.ok(typeof tool['version'] === 'string')
      expect(devDependencies[key]).toBe(`^${tool['version']}`)
    }

    expect(readFileSync(join(author, 'README.md'), 'utf8')).toContain(
      `@one-touch/plugin@${manifest.version}`,
    )
    mkdirSync(consumer)
    installArchives(author, 'isolated')
    runPackageCommand(author, 'run', 'build')
    runPackageCommand(author, 'run', 'typecheck')
    execFileSync(
      'oxlint',
      ['--config', resolve('.oxlintrc.jsonc'), 'src', 'tests/consumer.ts'],
      {
        cwd: author,
        stdio: 'inherit',
      },
    )
    runPackageCommand(author, 'test')
    runPackageCommand(author, 'pack', '--pack-destination', consumer)
    const archive = getArchiveFileName(name, version)

    cpSync(join(author, 'tests'), join(consumer, 'tests'), {
      recursive: true,
    })
    writeFileSync(
      join(consumer, 'package.json'),
      JSON.stringify({
        private: true,
        type: 'module',
        scripts: {
          test: scripts['test'],
          typecheck: scripts['typecheck'],
        },
        dependencies: {
          ...devDependencies,
          [name]: `file:./${archive}`,
        },
      }),
    )
    installArchives(consumer, 'isolated')
    const installed = join(consumer, 'node_modules', name)

    expect(existsSync(join(installed, 'src'))).toBe(false)
    expect(existsSync(join(installed, 'tests'))).toBe(false)
    expect(existsSync(join(installed, 'dist/index.d.ts'))).toBe(true)
    runPackageCommand(consumer, 'run', 'typecheck')
    runPackageCommand(consumer, 'test')
  } finally {
    cleanup()
  }
})
