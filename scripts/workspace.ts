import {
  appendFileSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  symlinkSync,
} from 'node:fs'
import { basename, join, relative, resolve } from 'node:path'
import { packagePaths } from './packages.ts'

/**
 * Link installed dependencies while keeping tool caches local to this run.
 * Workspace imports should resolve to the same source files as relative imports.
 */
function linkModules(source: string, target: string, root: string) {
  mkdirSync(target, {
    recursive: true,
  })

  for (const name of readdirSync(source)) {
    if (name.startsWith('.') && name !== '.bin' && name !== '.pnpm') {
      continue
    }

    const from = join(source, name)
    const to = join(target, name)

    if (name === '@one-touch') {
      linkModules(from, to, root)
      continue
    }

    const path = relative(process.cwd(), realpathSync(from))

    symlinkSync(
      packagePaths.get(basename(path)) === path ? join(root, path) : from,
      to,
      'junction',
    )
  }
}

/**
 * Copy current sources, including uncommitted edits, into a fresh workspace.
 */
export function createWorkspace() {
  mkdirSync('.artifacts/runs', {
    recursive: true,
  })
  const root = mkdtempSync(resolve('.artifacts/runs/run-'))

  for (const name of readdirSync('.')) {
    if (name.startsWith('.')) {
      continue
    }

    cpSync(name, join(root, name), {
      recursive: true,
      filter(source, target) {
        const file = basename(source)

        if (file === 'node_modules') {
          linkModules(resolve(source), target, root)

          return false
        }

        return (
          ![
            'dist',
            'coverage',
            '.swc',
            '.cache',
            '.artifacts',
            'test-results',
            'playwright-report',
          ].includes(file)
          && !file.endsWith('.tsbuildinfo')
          && !source.startsWith(join('docs', '.vitepress', 'cache'))
          && !source.startsWith(join('docs', '.vitepress', 'temp'))
        )
      },
    })
  }

  // The workspace shares installed dependencies. An implicit install here can
  // rewrite the parent checkout's command shims to point at temporary files.
  const config = join(root, 'pnpm-workspace.yaml')

  if (!readFileSync(config, 'utf8').includes('verifyDepsBeforeRun: false')) {
    appendFileSync(config, '\nverifyDepsBeforeRun: false\n')
  }

  return root
}

/**
 * Only standalone builds publish completed directories to the usual paths.
 * A concurrent publisher can replace the destination between the two renames.
 */
export function publish(root: string, path: string) {
  for (;;) {
    try {
      renameSync(path, join(mkdtempSync(join(root, 'old-')), 'dist'))
    } catch (error) {
      if (!(
        error instanceof Error
        && 'code' in error
        && error.code === 'ENOENT'
      )) {
        throw error
      }
    }

    try {
      renameSync(join(root, path), path)

      return
    } catch (error) {
      if (!(
        error instanceof Error
        && 'code' in error
        && ['EEXIST', 'ENOTEMPTY'].includes(String(error.code))
      )) {
        throw error
      }
    }
  }
}
