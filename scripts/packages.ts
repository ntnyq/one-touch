import { globSync } from 'node:fs'
import { basename, dirname } from 'node:path'

/**
 * Map each package's short name to its repository-relative directory.
 * Resolve from this module so examples can run from their own directories.
 */
export const packagePaths = new Map(
  globSync('packages/{*/*,one-touch}/package.json', {
    cwd: new URL('../', import.meta.url),
  }).map(file => {
    const directory = dirname(file)

    return [basename(directory), directory]
  }),
)
