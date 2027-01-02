import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'
import { basename, dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import template from '../templates/plugin/package.json' with { type: 'json' }
import { fetchVersionRange } from './registry.ts'

/**
 * Resolve files relative to the installed CLI, independent of the caller's cwd.
 */
const TEMPLATE_ROOT = fileURLToPath(
  new URL('../templates/plugin/', import.meta.url),
)

/**
 * npm limits package names to 214 characters.
 */
const MAX_NAME_LENGTH = 214

/**
 * Template marker for dependencies resolved when the project is generated.
 */
const REGISTRY_VERSION = '__REGISTRY_VERSION__'

/**
 * Resolve all tool versions before creating any files in the target directory.
 */
async function renderManifest() {
  const entries = await Promise.all(
    Object.entries(template.devDependencies).map(async ([name, range]) => {
      const resolved =
        range === REGISTRY_VERSION ? await fetchVersionRange(name) : range

      return [name, resolved] as const
    }),
  )
  const manifest = {
    ...template,
    devDependencies: Object.fromEntries(entries),
  }

  return `${JSON.stringify(manifest, null, 2)}\n`
}

/**
 * Derive an unscoped npm name from the final directory component.
 */
function getPackageName(target: string) {
  const name = basename(target)
    .toLowerCase()
    .replaceAll(/[^a-z0-9._-]+/g, '-')
    .replace(/^[._-]+/, '')

  if (
    !name
    || name.length > MAX_NAME_LENGTH
    || ['node_modules', 'favicon.ico'].includes(name)
  ) {
    throw new Error('Choose a directory with a valid npm package name.')
  }

  return name
}

/**
 * Render the bundled text files, preserving the plugin's own version and protocol.
 * @param directory - New or empty project directory.
 * @param version - Installed CLI version shared by OneTouch peers and development packages.
 * @returns Generated package name.
 */
export async function createProject(directory: string, version: string) {
  if (!directory.trim()) {
    throw new Error('Specify a project directory.')
  }

  const target = resolve(directory)
  const name = getPackageName(target)

  if (existsSync(target) && readdirSync(target).length) {
    throw new Error(`Directory is not empty: ${target}`)
  }

  const manifest = await renderManifest()

  for (const file of readdirSync(TEMPLATE_ROOT, {
    recursive: true,
    withFileTypes: true,
  })) {
    if (!file.isFile()) {
      continue
    }

    const path = join(file.parentPath, file.name)
    const output = join(target, relative(TEMPLATE_ROOT, path))
    const content =
      file.name === 'package.json' ? manifest : readFileSync(path, 'utf8')
    const source = content
      .replaceAll('one-touch-press-counter', name)
      .replaceAll('__ONE_TOUCH_VERSION__', version)

    mkdirSync(dirname(output), {
      recursive: true,
    })
    writeFileSync(output, source, {
      flag: 'wx',
    })
  }

  return name
}
