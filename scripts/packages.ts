import assert from 'node:assert/strict'
import { globSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { assertRecord, readJsonRecord } from './json.ts'

/**
 * Match scoped package directories and the unscoped aggregate package.
 */
export const PACKAGE_DIRECTORY_GLOB = 'packages/{*/*,one-touch}'

/**
 * Map each package's short name to its repository-relative directory.
 * Resolve from this module so examples can run from their own directories.
 */
export const packagePaths = new Map(
  globSync(`${PACKAGE_DIRECTORY_GLOB}/package.json`, {
    cwd: new URL('../', import.meta.url),
  }).map(file => {
    const directory = dirname(file)

    return [basename(directory), directory]
  }),
)

/**
 * Resolve a workspace folder name to its npm package name.
 * Only the aggregate package is published without a scope.
 */
export function getPublishedPackageName(folder: string) {
  return folder === 'one-touch' ? folder : `@one-touch/${folder}`
}

/**
 * Pair each package directory with its published name in discovery order.
 * @returns Checkout-relative paths and both forms of the package name.
 */
export function getWorkspacePackageEntries() {
  return Array.from(packagePaths, ([folder, directory]) => ({
    folder,
    directory,
    name: getPublishedPackageName(folder),
  }))
}

/**
 * Read the fields shared by source and installed package checks.
 * @param directory - Directory containing the package manifest.
 * @returns Manifest with validated identity and runtime dependency map.
 */
export function readPackageManifest(directory: string) {
  const data = readJsonRecord(join(directory, 'package.json'))
  const {
    name,
    version,
    dependencies = {},
    main,
    types,
    exports,
    publishConfig,
  } = data

  assert.ok(typeof name === 'string')
  assert.ok(typeof version === 'string')
  assertRecord(dependencies)

  return {
    ...data,
    name,
    version,
    dependencies,
    main,
    types,
    exports,
    publishConfig,
  }
}

/**
 * Locate an aggregate entry relative to the checkout being measured.
 * @param entry - Entry name without its TypeScript extension.
 * @returns Repository-relative source path.
 */
export function getPackageEntryPath(entry: string) {
  return `packages/one-touch/src/${entry}.ts`
}

/**
 * Resolve public entries and their scoped dependencies before package builds.
 * @param specifier - Bare module specifier from a loader or bundler.
 * @returns Relative source path, or undefined to defer to the host resolver.
 */
export function resolveWorkspaceSource(specifier: string) {
  const entry = /^one-touch(?:\/([\w-]+))?$/.exec(specifier)

  if (entry) {
    return getPackageEntryPath(entry[1] ?? 'index')
  }

  const scoped = /^@one-touch\/([\w-]+)$/.exec(specifier)
  const directory =
    scoped?.[1] === undefined ? undefined : packagePaths.get(scoped[1])

  return directory !== undefined ? join(directory, 'src/index.ts') : undefined
}

/**
 * Keep documentation aliases exact while allowing all H5 workspace imports.
 * @param root - Checkout containing the sources.
 * @param entries - Optional allowlist of aggregate entry names.
 * @returns Vite aliases for the requested source entries.
 */
export function createWorkspaceAliases(
  root: string,
  entries?: readonly string[],
) {
  if (entries) {
    return entries.map(entry => ({
      find:
        entry === 'index' ? /^one-touch$/ : new RegExp(`^one-touch/${entry}$`),
      replacement: resolve(root, getPackageEntryPath(entry)),
    }))
  }

  return [
    {
      find: 'one-touch',
      replacement: resolve(root, 'packages/one-touch/src'),
    },
    ...Array.from(packagePaths, ([name, directory]) => ({
      find: `@one-touch/${name}`,
      replacement: resolve(root, directory, 'src/index.ts'),
    })),
  ]
}
