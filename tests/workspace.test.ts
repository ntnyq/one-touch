import {
  existsSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { exec } from 'tinyexec'
import { expect, test } from 'vitest'
import { createGeneratedSuiteDirectory } from '../scripts/runGenerated.ts'
import { createIsolatedWorkspace } from '../scripts/workspace.ts'

test('keeps parallel build outputs and package resolution local to each run', ({
  onTestFinished,
}) => {
  const roots: string[] = []

  onTestFinished(() => {
    for (const root of roots) {
      rmSync(root, {
        recursive: true,
        force: true,
      })
    }
  })

  const suite = createGeneratedSuiteDirectory()

  onTestFinished(() =>
    rmSync(suite, {
      recursive: true,
      force: true,
    }),
  )
  writeFileSync(join(suite, 'gesture0.test.ts'), '')
  const first = createIsolatedWorkspace()

  roots.push(first)
  writeFileSync(join(first, 'tsconfig.tsbuildinfo'), 'first')
  const second = createIsolatedWorkspace()

  roots.push(second)
  expect(first).not.toBe(second)
  expect(existsSync(join(second, 'tsconfig.tsbuildinfo'))).toBe(false)

  for (const root of roots) {
    expect(existsSync(join(root, suite))).toBe(false)
    expect(
      realpathSync(
        join(root, 'packages/one-touch/node_modules/@one-touch/core'),
      ),
    ).toBe(realpathSync(join(root, 'packages/engine/core')))
    expect(realpathSync(join(root, 'node_modules/@one-touch/test-utils'))).toBe(
      realpathSync(join(root, 'packages/tooling/test-utils')),
    )
    expect(
      realpathSync(
        join(root, 'packages/integrations/react/node_modules/@types/react'),
      ),
    ).toBe(
      realpathSync('packages/integrations/react/node_modules/@types/react'),
    )
  }
})

test('runs the vanilla example without building workspace packages', async ({
  onTestFinished,
}) => {
  const cwd = createIsolatedWorkspace()

  onTestFinished(() =>
    rmSync(cwd, {
      recursive: true,
      force: true,
    }),
  )

  const config = readFileSync(join(cwd, 'pnpm-workspace.yaml'), 'utf8')

  expect(config.match(/^verifyDepsBeforeRun: false$/gm)).toHaveLength(1)

  await exec('pnpm', ['run', 'example'], {
    nodeOptions: {
      cwd,
    },
    throwOnError: true,
  })
  expect(existsSync(join(cwd, 'packages/one-touch/dist'))).toBe(false)
})
