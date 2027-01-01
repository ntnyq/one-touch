import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'

/**
 * Keep transient suites out of concurrent workspace copies.
 * @returns Unique directory relative to the checkout, removed by the caller.
 */
export function createGeneratedSuiteDirectory() {
  const base = 'examples/vanilla/.artifacts'

  mkdirSync(base, {
    recursive: true,
  })

  return mkdtempSync(`${base}/generated-`)
}

/**
 * Execute generated Vitest files against workspace imports and remove the temporary suite.
 * @param sources - Test modules emitted by the inspector.
 */
export function runGeneratedGestureTests(sources: string[]) {
  const dir = createGeneratedSuiteDirectory()

  try {
    const files = sources.map((source, index) => {
      const file = `${dir}/gesture${index}.test.ts`

      writeFileSync(file, source)

      return file
    })

    writeFileSync(
      `${dir}/vitest.config.mjs`,
      `export default { resolve:{tsconfigPaths:true},test:{include:${JSON.stringify(files)}} }`,
    )
    execFileSync(
      process.execPath,
      [
        'node_modules/vitest/vitest.mjs',
        'run',
        '--config',
        `${dir}/vitest.config.mjs`,
        ...files,
      ],
      {
        stdio: 'pipe',
      },
    )
  } finally {
    rmSync(dir, {
      recursive: true,
      force: true,
    })
  }
}
