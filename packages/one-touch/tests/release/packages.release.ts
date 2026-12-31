import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { API } from 'typescript/sync'
import { beforeAll, describe, expect, test } from 'vitest'
import api from './api.json'
import { archives, root } from './fixtures.ts'

const releaseVersion = manifest('packages/one-touch').version

function record(value: unknown): asserts value is Record<string, unknown> {
  assert.ok(
    typeof value === 'object' && value !== null && !Array.isArray(value),
  )
}

function manifest(folder: string) {
  const data: unknown = JSON.parse(
    readFileSync(join(folder, 'package.json'), 'utf8'),
  )

  record(data)
  const {
    name,
    version,
    main,
    types,
    exports,
    dependencies = {},
    publishConfig,
  } = data

  assert.ok(typeof version === 'string')
  record(dependencies)
  record(publishConfig)

  return {
    name,
    version,
    main,
    types,
    exports,
    dependencies,
    publishConfig,
  }
}

function checkPackage({ directory, name, target }: (typeof archives)[number]) {
  const version = releaseVersion
  const source = manifest(directory)

  assert.equal(source.name, name)
  assert.equal(source.version, version, name)
  assert.ok(Object.hasOwn(api, name), name)
  const pkg = manifest(target)

  assert.equal(pkg.name, name)
  assert.equal(pkg.version, version)
  record(pkg.exports)
  assert.equal(pkg.publishConfig['access'], 'public')
  assert.equal(pkg.exports['./package.json'], './package.json')
  assert.equal(pkg.main, './dist/index.js')
  assert.equal(pkg.types, './dist/index.d.ts')

  for (const file of ['README.md', 'README.zh-CN.md', 'LICENSE']) {
    assert.ok(existsSync(join(target, file)), `${name}/${file}`)
  }

  if (name === '@one-touch/miniprogram') {
    assert.equal(
      readFileSync(join(target, 'native.uts'), 'utf8'),
      readFileSync(join(directory, 'native.uts'), 'utf8'),
    )
    assert.equal(
      readFileSync(join(target, 'transform.wxs'), 'utf8'),
      readFileSync(join(directory, 'transform.wxs'), 'utf8'),
    )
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

  const paths = Object.keys(pkg.exports).filter(key => key !== './package.json')

  for (const path of paths) {
    const base = path === '.' ? './dist/index' : path.replace('./', './dist/')

    assert.deepEqual(
      pkg.exports[path],
      {
        types: `${base}.d.ts`,
        default: `${base}.js`,
      },
      name + path,
    )
  }
}

test.each(archives)('checks the $name archive', checkPackage)

test('publishes JSDoc for every member of public factory results', () => {
  const file = join(root, 'factoryResults.mts')

  writeFileSync(
    file,
    `
    import { createBinding, createPluginBinding } from '@one-touch/bindings'
    import { createGesture } from '@one-touch/core'
    import { createDebugger, createRecorder } from '@one-touch/devtools'
    import { createLogicalClock } from '@one-touch/manager'
    import { createTouchHandlers } from '@one-touch/miniprogram'
    import { createGestureDriver, createInput, createTestClock } from '@one-touch/test-utils'
    import { createDOMDriver } from '@one-touch/test-utils/dom'
    import { createMiniProgramDriver, createMiniGameDriver } from '@one-touch/test-utils/miniprogram'
    import { createPlaywrightDriver } from '@one-touch/test-utils/playwright'

    const controller = createBinding()
    export type BindingController = typeof controller
    export type PluginController = ReturnType<typeof createPluginBinding>
    export type Binding = BindingController['binding']
    export type Gesture = ReturnType<typeof createGesture>
    export type GestureFrame = NonNullable<ReturnType<Gesture['getState']>>
    export type Debugger = ReturnType<typeof createDebugger>
    export type DebuggerState = ReturnType<Debugger['getState']>
    export type Recorder = ReturnType<typeof createRecorder>
    export type Recording = ReturnType<Recorder['stop']>
    export type LogicalClock = ReturnType<typeof createLogicalClock>
    export type Clock = LogicalClock['clock']
    export type TouchHandlers = ReturnType<typeof createTouchHandlers>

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
    const pkg = manifest(target)

    record(pkg.exports)

    return Object.keys(pkg.exports)
      .filter(key => key !== './package.json')
      .map(key => name + key.slice(1))
  })

  expect(entries.toSorted()).toStrictEqual(Object.keys(api).toSorted())
})

describe('Node.js imports', () => {
  let exportsByEntry: Record<string, unknown>

  beforeAll(() => {
    execFileSync(
      process.execPath,
      ['packages/one-touch/tests/release/imports.ts'],
      {
        stdio: 'inherit',
      },
    )

    const data: unknown = JSON.parse(
      readFileSync(join(root, 'exports.json'), 'utf8'),
    )

    record(data)
    exportsByEntry = data
  })

  test.each(Object.entries(api))(
    'checks the runtime exports of %s',
    (name, { values }) => {
      expect(exportsByEntry[name]).toStrictEqual(values)
    },
  )
})
