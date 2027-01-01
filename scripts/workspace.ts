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
 * @param source - Installed dependency directory in the checkout.
 * @param target - Corresponding directory in the isolated workspace.
 * @param root - Workspace root used to resolve local packages.
 */
function linkWorkspaceDependencies(
  source: string,
  target: string,
  root: string,
) {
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
      linkWorkspaceDependencies(from, to, root)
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
 * @returns Absolute path to the temporary workspace.
 */
export function createIsolatedWorkspace() {
  mkdirSync('.artifacts/runs', {
    recursive: true,
  })
  const root = mkdtempSync(resolve('.artifacts/runs/run-'))

  for (const name of readdirSync('.')) {
    // The packed plugin template is linted after its public dependencies are installed.
    if (name.startsWith('.') && name !== '.oxlintrc.jsonc') {
      continue
    }

    cpSync(name, join(root, name), {
      recursive: true,
      filter(source, target) {
        const file = basename(source)

        if (file === 'node_modules') {
          linkWorkspaceDependencies(resolve(source), target, root)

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
 * Check whether a filesystem error matches one of the expected codes.
 * @param error - Value caught during a directory rename.
 * @param codes - Codes handled by the caller.
 * @returns Whether the caller can handle this error.
 */
function hasErrorCode(error: unknown, ...codes: string[]) {
  return (
    error instanceof Error
    && 'code' in error
    && codes.some(code => code === error.code)
  )
}

/**
 * Move a completed output directory from the isolated workspace into the checkout.
 * Retry if a concurrent build replaces the destination between the two renames.
 * @param root - Absolute path to the isolated workspace.
 * @param path - Directory relative to both the workspace and the checkout.
 */
export function replaceOutputDirectory(root: string, path: string) {
  for (;;) {
    try {
      renameSync(path, join(mkdtempSync(join(root, 'old-')), 'dist'))
    } catch (error) {
      if (!hasErrorCode(error, 'ENOENT')) {
        throw error
      }
    }

    try {
      renameSync(join(root, path), path)

      return
    } catch (error) {
      if (!hasErrorCode(error, 'EEXIST', 'ENOTEMPTY')) {
        throw error
      }
    }
  }
}
