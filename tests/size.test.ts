import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { brotliCompressSync, constants, gzipSync } from 'node:zlib'
import { expect, test } from 'vitest'
import { measureBundleBytes } from '../bench/bundle.ts'
import { packagePaths } from '../scripts/packages.ts'
import { createTemporaryDirectory } from './shared/temporaryDirectory.ts'

test('reports both compressed byte counts for the same source', () => {
  const code = "export const message = '手势'".repeat(100)

  expect(measureBundleBytes(code)).toStrictEqual({
    gzip: gzipSync(code, {
      level: 9,
    }).length,
    brotli: brotliCompressSync(code, {
      params: {
        [constants.BROTLI_PARAM_QUALITY]: 11,
      },
    }).length,
  })
})

test('compares DOM and factory consumers in the local and CI reports', () => {
  const { path, cleanup } = createTemporaryDirectory('one-touch-size-')

  try {
    const summary = join(path, 'summary.md')
    const output = execFileSync(process.execPath, ['bench/size.ts', '.'], {
      encoding: 'utf8',
      env: {
        ...process.env,
        GITHUB_STEP_SUMMARY: summary,
      },
    })

    expect(readFileSync(summary, 'utf8')).toBe(output)
    expect(output).toContain('Δ gzip B | Brotli B | Base Brotli B | Δ Brotli B')
    const rows = new Map(
      output
        .trim()
        .split('\n')
        .slice(2)
        .map(line => {
          const [, entry, ...cells] = line.split('|').map(cell => cell.trim())
          const [gzip, baseGzip, deltaGzip, brotli, baseBrotli, deltaBrotli] =
            cells.map(Number)

          expect([baseGzip, deltaGzip, baseBrotli, deltaBrotli]).toStrictEqual([
            gzip,
            0,
            brotli,
            0,
          ])

          return [
            entry,
            {
              gzip,
              brotli,
            },
          ] as const
        }),
    )

    expect(rows.size).toBe(14)
    expect(rows.get('OnlyTap')?.gzip).toBeGreaterThan(0)
    expect(rows.get('OnlyTap')?.brotli).toBeGreaterThan(0)

    for (const codec of ['gzip', 'brotli'] as const) {
      const preset = rows.get('Default')?.[codec]

      assert.ok(preset !== undefined)
      expect(preset).toBeGreaterThan(0)
      expect(rows.get('Default+DOM')?.[codec]).toBeGreaterThan(preset)
      expect(rows.get('Tap')?.[codec]).toBeLessThan(preset)
    }
  } finally {
    cleanup()
  }
}, 30000)

test('omits only the unsupported selection baseline for a source tree without declarations', () => {
  const { path, cleanup } = createTemporaryDirectory('one-touch-base-')

  try {
    for (const directory of packagePaths.values()) {
      const source = join(directory, 'src')
      const manifest = join(directory, 'package.json')

      cpSync(source, join(path, source), {
        recursive: true,
      })
      cpSync(manifest, join(path, manifest))
    }

    const output = execFileSync(process.execPath, ['bench/size.ts', path], {
      encoding: 'utf8',
      env: {
        ...process.env,
        GITHUB_STEP_SUMMARY: join(path, 'summary.md'),
      },
    })

    expect(output).toMatch(/^\| OnlyTap \| \d+ \| — \| — \| \d+ \| — \| — \|$/m)
    expect(output).toMatch(
      /^\| Default \| \d+ \| \d+ \| 0 \| \d+ \| \d+ \| 0 \|$/m,
    )
  } finally {
    cleanup()
  }
}, 30000)
