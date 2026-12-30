import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'

/**
 * Execute generated Vitest files against workspace imports and remove the temporary suite.
 * @param sources - Test modules emitted by the inspector.
 */
export function runGenerated(sources: string[]) {
  const dir = mkdtempSync('examples/vanilla/generated-')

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
