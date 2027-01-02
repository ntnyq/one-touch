import { spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { readJsonRecord } from '../../../../scripts/json.ts'
import { createTemporaryDirectory } from '../../../../tests/shared/temporaryDirectory.ts'
import { version } from '../package.json' with { type: 'json' }

const registry = pathToFileURL(resolve('tests/shared/mockRegistry.ts')).href
const cli = resolve('packages/tooling/create/src/cli.ts')
let directory: ReturnType<typeof createTemporaryDirectory>

beforeEach(() => {
  directory = createTemporaryDirectory('one-touch-create-')
})
afterEach(() => directory.cleanup())

function runWithRegistry(host: string, ...args: string[]) {
  return spawnSync(process.execPath, ['--import', registry, cli, ...args], {
    cwd: directory.path,
    encoding: 'utf8',
    env: {
      ...process.env,
      npm_config_registry: `https://${host}/`,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
}

function run(...args: string[]) {
  return runWithRegistry('registry.invalid', ...args)
}

function getWorkspaceRange(name: string) {
  const { version: installed } = readJsonRecord(
    join('node_modules', name, 'package.json'),
  )

  return `^${String(installed)}`
}

it('uses the plugin template and updates self imports, docs and dependencies', () => {
  const target = join(directory.path, 'My Plugin')

  mkdirSync(target)
  expect(run('My Plugin').status).toBe(0)

  for (const file of [
    'README.md',
    'README.zh-CN.md',
    'tests/counter.test.ts',
    'tests/consumer.ts',
    'src/plugins.ts',
    'package.json',
  ]) {
    const content = readFileSync(join(target, file), 'utf8')

    expect(content).toContain('my-plugin')
    expect(content).not.toContain('ONE_TOUCH_VERSION')
    expect(content).not.toContain('one-touch-press-counter')
  }

  expect(readFileSync(join(target, 'package.json'), 'utf8')).toContain(
    `"@one-touch/plugin": "${version}"`,
  )
})

it.each([
  ['error.invalid', 'HTTP 503'],
  ['invalid.invalid', 'Invalid version'],
])('uses workspace versions when %s fails', (host, message) => {
  const result = runWithRegistry(host, 'demo')

  expect(result.status).toBe(0)
  expect(result.stderr).toContain(message)
  expect(
    readJsonRecord(join(directory.path, 'demo/package.json'))[
      'devDependencies'
    ],
  ).toMatchObject({
    '@types/node': getWorkspaceRange('@types/node'),
    typescript: getWorkspaceRange('typescript'),
    vite: getWorkspaceRange('vite'),
    vitest: getWorkspaceRange('vitest'),
  })
})

it('keeps successful lookups when one request fails', () => {
  const result = runWithRegistry('mixed.invalid', 'demo')

  expect(result.status).toBe(0)
  expect(result.stderr).toContain('Network unavailable')
  expect(
    readJsonRecord(join(directory.path, 'demo/package.json'))[
      'devDependencies'
    ],
  ).toMatchObject({
    '@one-touch/plugin': version,
    '@types/node': '^99.1.2',
    typescript: '^99.1.2',
    vite: getWorkspaceRange('vite'),
    vitest: '^99.1.2',
  })
})

it('accepts a nested directory and the short template flag', () => {
  expect(run('nested/plugin', '-t', 'plugin').status).toBe(0)
  expect(readdirSync(join(directory.path, 'nested/plugin/tests'))).toContain(
    'protocol.test.ts',
  )
})

it('leaves existing files untouched', () => {
  const file = join(directory.path, 'package.json')

  writeFileSync(file, 'keep')
  expect(run('.').status).toBe(1)
  expect(readFileSync(file, 'utf8')).toBe('keep')
  expect(readdirSync(directory.path)).toStrictEqual(['package.json'])
})

it.each(
  [
    [],
    ['bad', '--template', 'other'],
    ['a', 'b'],
    ['--unknown'],
    ['node_modules'],
    ['...'],
  ].map(args => ({
    args,
  })),
)('rejects $args without writing files', ({ args }) => {
  expect(run(...args).status).toBe(1)
  expect(readdirSync(directory.path)).toStrictEqual([])
})

it('prints help and version without creating a project', () => {
  expect(run('--version').stdout.trim()).toBe(version)
  expect(run('-h').stdout).toContain('--template plugin')
  expect(readdirSync(directory.path)).toStrictEqual([])
})
