import { rmSync } from 'node:fs'
import { exec, NonZeroExitError } from 'tinyexec'
import { packagePaths } from './packages.ts'
import { createWorkspace, publish } from './workspace.ts'

const [task = 'test', ...args] = process.argv.slice(2)
const cwd = createWorkspace()

/**
 * Run a command in the isolated workspace and stop on failure.
 * @param command - Executable to launch.
 * @param commandArgs - Arguments passed to the executable.
 */
async function run(command: string, commandArgs: string[]) {
  await exec(command, commandArgs, {
    nodeOptions: {
      cwd,
      stdio: 'inherit',
    },
    throwOnError: true,
  })
}

/**
 * Build all inputs in the same workspace as their consumers.
 */
async function execute() {
  if (task !== 'docs:build') {
    await run('pnpm', [
      '--filter',
      './packages/**',
      'run',
      'build',
      ...(task === 'build' ? args : []),
    ])
  }

  switch (task) {
    case 'build':
      for (const directory of packagePaths.values()) {
        publish(cwd, `${directory}/dist`)
      }

      break
    case 'typecheck':
      await typecheck()
      break
    case 'example:hosts':
      await run('vitest', [
        'run',
        '--config',
        'vitest.release.config.ts',
        '--project',
        'hosts',
        ...args,
      ])

      for (const name of ['taro-react', 'taro-vue', 'uni-app']) {
        publish(cwd, `examples/${name}/dist`)
      }

      break
    case 'example:wechat':
      await run(process.execPath, ['examples/buildWechat.ts', ...args])
      publish(cwd, 'examples/wechat/dist')
      break
    default:
      await verify()
  }
}

/**
 * Check workspace sources, platform examples and generated package consumers.
 */
async function typecheck() {
  await run(process.execPath, [
    'packages/one-touch/tests/release/prepare.ts',
    '--types',
  ])
  await run('tsc', [
    '-b',
    '--force',
    '.',
    'examples/wechat',
    'examples/taro-react',
    'examples/platforms',
    'skills',
    '.artifacts/release-types/portable.json',
    '.artifacts/release-types/frameworks.json',
    '.artifacts/release-types/readmes.json',
    ...args,
  ])
}

/**
 * Reuse the current build for all stages of a full test run.
 */
async function verify() {
  if (task === 'test') {
    await run('vitest', ['run'])
  }

  if (task === 'test' || task === 'test:packages') {
    await run('vitest', [
      'run',
      '--config',
      'vitest.release.config.ts',
      '--project',
      'packed',
      '--project',
      'hosts',
      ...args,
    ])

    if (task === 'test:packages') {
      return
    }
  }

  await run('pnpm', [
    '--filter',
    '@one-touch/docs',
    'run',
    'build',
    ...(task === 'docs:build' ? args : []),
  ])

  if (task === 'docs:build') {
    publish(cwd, 'docs/.vitepress/dist')

    return
  }

  await run('playwright', [
    'test',
    '--config',
    'e2e/playwright.config.ts',
    ...args,
  ])
}

console.log(`Workspace: ${cwd}`)

try {
  await execute()
  rmSync(cwd, {
    recursive: true,
    force: true,
  })
} catch (error) {
  if (!(error instanceof NonZeroExitError)) {
    throw error
  }

  process.exitCode = error.exitCode
}
