import { createRequire } from 'node:module'
import { readJsonRecord } from '../../scripts/json.ts'

const resolvePackage = createRequire(import.meta.url).resolve
const tools = new Set(['@types/node', 'typescript', 'vite', 'vitest'])

globalThis.fetch = async input => {
  const url = new URL(input instanceof Request ? input.url : input)
  const name = decodeURIComponent(url.pathname.slice(1, -'/latest'.length))

  if (!tools.has(name) || !url.pathname.endsWith('/latest')) {
    throw new Error(`Unexpected registry request: ${url.pathname}`)
  }

  if (url.hostname === 'mixed.invalid') {
    if (name === 'vite') {
      throw new Error('Network unavailable')
    }

    return Response.json({
      version: '99.1.2',
    })
  }

  if (url.hostname === 'error.invalid') {
    return new Response(null, {
      status: 503,
    })
  }

  const { version } = readJsonRecord(resolvePackage(`${name}/package.json`))

  return Response.json({
    version: url.hostname === 'invalid.invalid' ? 'latest' : version,
  })
}
