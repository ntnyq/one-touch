import { brotliCompressSync, constants, gzipSync } from 'node:zlib'
import { rolldown } from 'rolldown'
import type { InputOptions, RolldownOutput } from 'rolldown'

/**
 * Maximum compression levels for the published byte comparisons.
 */
const GZIP_LEVEL = 9
/**
 * Use Brotli quality 11 for precompressed static assets.
 */
const BROTLI_QUALITY = 11

/**
 * Full aggregate entries in the order used by the latency report.
 */
export const BENCHMARK_ENTRIES = ['core', 'index'] as const

/**
 * Reject split bundles and imports that would escape the size measurement.
 * @param output - Files emitted for one entry.
 * @param external - Framework runtimes excluded from the measured code.
 */
function assertSingleChunk(
  output: RolldownOutput['output'],
  external: readonly string[],
) {
  const [chunk] = output

  if (
    output.length !== 1
    || chunk.imports.some(name => !external.includes(name))
    || chunk.dynamicImports.length
  ) {
    throw new Error('Expected one chunk with only declared external imports')
  }
}

/**
 * Compile a single minified ES module outside the timed workload.
 * @param input - File or virtual entry to build.
 * @param options - Checkout-specific resolution and allowed runtime imports.
 * @returns The validated chunk, including the retained module identifiers.
 */
export async function buildBenchmarkBundle(
  input: string,
  options: Pick<InputOptions, 'plugins'> & {
    external?: readonly string[]
  } = {},
) {
  const { external = [], ...config } = options
  const build = await rolldown({
    input,
    platform: 'neutral',
    external: [...external],
    ...config,
  })

  try {
    const { output } = await build.generate({
      format: 'esm',
      minify: true,
    })

    assertSingleChunk(output, external)

    return output[0]
  } finally {
    await build.close()
  }
}

/**
 * Measure the emitted code with the same compression level for both reports.
 * @param code - Minified JavaScript.
 * @returns Gzip size in bytes.
 */
export function getGzipBytes(code: string) {
  return gzipSync(code, {
    level: GZIP_LEVEL,
  }).length
}

/**
 * Compress the same minified module with both encoders.
 * @param code - Emitted JavaScript, including the consumer wrapper.
 * @returns Transfer sizes in bytes.
 */
export function measureBundleBytes(code: string) {
  return {
    gzip: getGzipBytes(code),
    brotli: brotliCompressSync(code, {
      params: {
        [constants.BROTLI_PARAM_QUALITY]: BROTLI_QUALITY,
      },
    }).length,
  }
}
