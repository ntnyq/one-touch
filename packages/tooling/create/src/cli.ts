#!/usr/bin/env node
import { createInterface } from 'node:readline/promises'
import { parseArgs } from 'node:util'
import manifest from '../package.json' with { type: 'json' }
import { createProject } from './project.ts'

/**
 * The only bundled template is selected without prompting.
 */
const TEMPLATE = 'plugin'

/**
 * Default directory offered by the interactive prompt.
 */
const DEFAULT_DIRECTORY = 'my-plugin'

/**
 * Ask for a directory only when a terminal can answer the prompt.
 */
async function promptDirectory() {
  if (!process.stdin.isTTY) {
    throw new Error('Specify a project directory or run with --help.')
  }

  const prompt = createInterface({
    input: process.stdin,
    output: process.stdout,
  })

  try {
    const answer = await prompt.question(
      `Project directory (${DEFAULT_DIRECTORY}): `,
    )

    return answer.trim() || DEFAULT_DIRECTORY
  } finally {
    prompt.close()
  }
}

/**
 * Parse the CLI before performing any filesystem operations.
 */
async function run() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      template: {
        type: 'string',
        short: 't',
        default: TEMPLATE,
      },
      help: {
        type: 'boolean',
        short: 'h',
      },
      version: {
        type: 'boolean',
        short: 'v',
      },
    },
  })

  if (values.help === true) {
    console.log(`Usage: pnpm create @one-touch [directory] [options]
  -t, --template plugin   Create a plugin project (default)
  -v, --version           Print the version
  -h, --help              Show this help`)

    return
  }

  if (values.version === true) {
    console.log(manifest.version)

    return
  }

  if (values.template !== TEMPLATE) {
    throw new Error(
      `Unknown template "${values.template}". Available: ${TEMPLATE}`,
    )
  }

  if (positionals.length > 1) {
    throw new Error('Specify only one project directory.')
  }

  const directory = positionals[0] ?? (await promptDirectory())
  const name = await createProject(directory, manifest.version)

  console.log(`Created ${name} in ${directory}.
Run these commands in the project directory:
  pnpm install
  pnpm run build
  pnpm run typecheck
  pnpm test`)
}

try {
  await run()
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
}
