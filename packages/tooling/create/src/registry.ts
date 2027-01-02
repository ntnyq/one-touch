import typescript from 'typescript/package.json' with { type: 'json' }
import vite from 'vite/package.json' with { type: 'json' }
import vitest from 'vitest/package.json' with { type: 'json' }
// TypeScript treats direct @types imports as declaration files, including JSON.
import nodeTypes from '../../../../node_modules/@types/node/package.json' with { type: 'json' }

/**
 * Bundle the workspace tool versions so a failed lookup needs no local install.
 */
const FALLBACK_VERSIONS = new Map([
  [nodeTypes.name, nodeTypes.version],
  [typescript.name, typescript.version],
  [vite.name, vite.version],
  [vitest.name, vitest.version],
])

/**
 * Default npm registry when the package manager supplies no custom URL.
 */
const DEFAULT_REGISTRY = 'https://registry.npmjs.org/'

/**
 * Bound the time spent waiting for registry headers and response bodies.
 */
const REQUEST_TIMEOUT_MS = 15000

/**
 * Accept stable npm versions only, excluding ranges, tags and leading zeroes.
 */
const STABLE_VERSION = /^(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}$/

/**
 * Validate the registry payload before using it in the generated manifest.
 */
function parseVersionRange(data: unknown) {
  if (
    data === null
    || typeof data !== 'object'
    || !('version' in data)
    || typeof data.version !== 'string'
    || !STABLE_VERSION.test(data.version)
  ) {
    throw new Error('Invalid version in registry response')
  }

  return `^${data.version}`
}

/**
 * Resolve the latest release of one development tool through the npm registry.
 * @param name - Published package name, including its scope when present.
 * @returns A caret range based on the latest tag or the workspace version at build time.
 */
export async function fetchVersionRange(name: string) {
  const registry =
    process.env['npm_config_registry']
    ?? process.env['NPM_CONFIG_REGISTRY']
    ?? DEFAULT_REGISTRY
  const base = registry.endsWith('/') ? registry : `${registry}/`
  const path = `${name.replace('/', '%2f')}/latest`

  try {
    const response = await fetch(new URL(path, base), {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }

    const data: unknown = await response.json()

    return parseVersionRange(data)
  } catch (error) {
    const fallback = FALLBACK_VERSIONS.get(name)

    if (fallback === undefined) {
      throw error
    }

    const reason = error instanceof Error ? error.message : String(error)

    console.warn(
      `Cannot resolve ${name} from the npm registry (${reason}). Using ^${fallback}.`,
    )

    return `^${fallback}`
  }
}
