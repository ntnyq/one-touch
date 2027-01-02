import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { API } from 'typescript/sync'
import { beforeAll, describe, expect, test } from 'vitest'
import { assertRecord, readJsonRecord } from '../../../../scripts/json.ts'
import { readPackageManifest } from '../../../../scripts/packages.ts'
import { api, readExportNames } from './shared/api.ts'
import { archives, root } from './shared/fixtures.ts'

const releaseVersion = readReleaseManifest('packages/one-touch').version

function readReleaseManifest(folder: string) {
  const manifest = readPackageManifest(folder)
  const { publishConfig } = manifest

  assertRecord(publishConfig)

  return {
    ...manifest,
    publishConfig,
  }
}

function getExportPaths(exports: unknown) {
  assertRecord(exports)

  return {
    exports,
    paths: Object.keys(exports).filter(key => key !== './package.json'),
  }
}

function verifyPackageArchive({
  directory,
  name,
  target,
}: (typeof archives)[number]) {
  const version = releaseVersion
  const source = readReleaseManifest(directory)

  assert.equal(source.name, name)
  assert.equal(source.version, version, name)
  const pkg = readReleaseManifest(target)
  const { exports, paths } = getExportPaths(pkg.exports)

  assert.equal(pkg.name, name)
  assert.equal(pkg.version, version)
  assert.equal(pkg.publishConfig['access'], 'public')
  assert.equal(exports['./package.json'], './package.json')

  for (const file of ['README.md', 'README.zh-CN.md', 'LICENSE']) {
    assert.ok(existsSync(join(target, file)), `${name}/${file}`)
  }

  if (name === '@one-touch/create') {
    assert.deepEqual(paths, [])
    assert.deepEqual(readJsonRecord(join(target, 'package.json'))['bin'], {
      'create-one-touch': './dist/cli.js',
    })
    assert.ok(existsSync(join(target, 'dist/cli.js')))

    return
  }

  assert.ok(Object.hasOwn(api, name), name)
  assert.equal(pkg.main, './dist/index.js')
  assert.equal(pkg.types, './dist/index.d.ts')

  if (name === '@one-touch/miniprogram') {
    for (const file of ['native.uts', 'transform.wxs']) {
      assert.equal(
        readFileSync(join(target, file), 'utf8'),
        readFileSync(join(directory, file), 'utf8'),
        file,
      )
    }
  }

  for (const [dep, range] of Object.entries(source.dependencies)) {
    if (range === 'workspace:*') {
      assert.equal(pkg.dependencies[dep], version, `${name} -> ${dep}`)
    }
  }

  if (name === '@one-touch/test-utils') {
    assert.deepEqual(Object.keys(pkg.dependencies).toSorted(), [
      '@one-touch/core',
      '@one-touch/manager',
    ])

    for (const file of readdirSync(join(target, 'dist'))) {
      if (!file.startsWith('playwright.') && /\.(js|ts)$/.test(file)) {
        assert.doesNotMatch(
          readFileSync(join(target, 'dist', file), 'utf8'),
          /playwright|vitest|@jest|node:timers/i,
          file,
        )
      }
    }
  }

  for (const path of paths) {
    const file = path.replace(/-[a-z]/g, part => part.slice(1).toUpperCase())
    const base = file === '.' ? './dist/index' : file.replace('./', './dist/')

    assert.deepEqual(
      exports[path],
      {
        types: `${base}.d.ts`,
        default: `${base}.js`,
      },
      name + path,
    )

    const entry = name + path.slice(1)
    const expected = api[entry]

    assert.ok(expected, entry)
    assert.deepEqual(
      readExportNames(join(target, `${base}.d.ts`)),
      [...expected.values, ...expected.types].toSorted(),
      `${entry} declaration exports`,
    )
  }
}

test.each(archives)('checks the $name archive', verifyPackageArchive)

test('publishes JSDoc for every member of public factory results', () => {
  const file = join(root, 'factoryResults.mts')

  writeFileSync(
    file,
    `
    import { createBinding, createPluginBinding } from '@one-touch/bindings'
    import { createSession } from '@one-touch/core'
    import { createDebugger, createRecorder } from '@one-touch/devtools'
    import { createLogicalClock } from '@one-touch/manager'
    import { createTouchHandlers } from '@one-touch/miniprogram'
    import { createNativeTouchHandlers, useNativeGesture } from '@one-touch/react-native'
    import { createGestureDriver, createInput, createTestClock } from '@one-touch/test-utils'
    import { createDOMDriver } from '@one-touch/test-utils/dom'
    import { createMiniProgramDriver, createMiniGameDriver } from '@one-touch/test-utils/miniprogram'
    import { createPlaywrightDriver } from '@one-touch/test-utils/playwright'

    const controller = createBinding()
    export type BindingController = typeof controller
    export type PluginController = ReturnType<typeof createPluginBinding>
    export type Binding = BindingController['binding']
    export type Gesture = ReturnType<typeof createSession>
    export type GestureFrame = NonNullable<ReturnType<Gesture['getState']>>
    export type Debugger = ReturnType<typeof createDebugger>
    export type DebuggerState = ReturnType<Debugger['getState']>
    export type Recorder = ReturnType<typeof createRecorder>
    export type Recording = ReturnType<Recorder['stop']>
    export type LogicalClock = ReturnType<typeof createLogicalClock>
    export type Clock = LogicalClock['clock']
    export type TouchHandlers = ReturnType<typeof createTouchHandlers>
    export type NativeHandlers = ReturnType<typeof createNativeTouchHandlers>
    export type NativeBinding = ReturnType<typeof useNativeGesture>

    export type Input = ReturnType<typeof createInput>
    export type TestClock = ReturnType<typeof createTestClock>
    export type Direct = ReturnType<typeof createGestureDriver>
    export type DOM = ReturnType<typeof createDOMDriver>
    export type MiniProgram = ReturnType<typeof createMiniProgramDriver>
    export type MiniGame = ReturnType<typeof createMiniGameDriver>
    export type Target = MiniGame['target']
    export type Playwright = Awaited<ReturnType<typeof createPlaywrightDriver>>
  `,
  )

  using compiler = new API()
  using snapshot = compiler.createSnapshot({
    createPrograms: [
      {
        rootFiles: [file],
        compilerOptions: {},
      },
    ],
  })
  const [project] = snapshot.getProjects()

  assert.ok(project)
  const { checker, program } = project
  const source = program.getSourceFile(file)

  assert.ok(source)
  const entry = checker.getSymbolAtLocation(source)

  assert.ok(entry)

  for (const result of checker.getExportsOfModule(entry)) {
    const type = checker.getDeclaredTypeOfSymbol(result)
    const fields = checker.getPropertiesOfType(type)

    assert.ok(fields.length, result.name)

    for (const field of fields) {
      assert.ok(
        checker.getDocumentationCommentOfSymbol(field),
        `${result.name}.${field.name}`,
      )
    }
  }
})

test('publishes exactly the documented entry points', () => {
  const entries = archives.flatMap(({ name, target }) => {
    const pkg = readReleaseManifest(target)

    return getExportPaths(pkg.exports).paths.map(key => name + key.slice(1))
  })

  expect(entries.toSorted()).toStrictEqual(Object.keys(api).toSorted())
})

describe('Node.js imports', () => {
  let exportsByEntry: Record<string, unknown>

  beforeAll(() => {
    execFileSync(
      process.execPath,
      ['packages/one-touch/tests/release/shared/imports.ts'],
      {
        stdio: 'inherit',
      },
    )

    exportsByEntry = readJsonRecord(join(root, 'exports.json'))
  })

  test.each(Object.entries(api))(
    'checks the runtime exports of %s',
    (name, { values }) => {
      expect(exportsByEntry[name]).toStrictEqual(values)
    },
  )
})

test('executes published native worklets while the host event loop is blocked', () => {
  expect(() =>
    execFileSync(process.execPath, [
      'examples/react-native/blockedRuntime.mts',
      join(root, 'node_modules/@one-touch'),
    ]),
  ).not.toThrow()
})
