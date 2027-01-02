import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Resolve rendered links using the same clean URLs as the browser.
 * @param html - Static HTML emitted by VitePress.
 * @param page - Absolute URL of the referring page.
 * @returns Local API links with decoded fragments.
 */
function readApiLinks(html: string, page: URL) {
  const links = []

  for (const [, href] of html.matchAll(/<a\b[^>]* href="([^"]*#[^"]+)"/g)) {
    assert.ok(href !== undefined)
    const url = new URL(href, page)
    const target = url.pathname.replace(/\.html$/, '')

    if (
      url.origin === page.origin
      && /^\/(?:zh\/)?(?:api\/|guide\/api$)/.test(target)
    ) {
      links.push(`${target}#${decodeURIComponent(url.hash.slice(1))}`)
    }
  }

  return links
}

/**
 * Check fragments after VitePress has resolved Markdown paths and rendered the
 * Vue index. Each locale must link to every detail heading exactly once.
 * @param outDir - Generated site root.
 * @param origin - Documentation origin for resolving relative and absolute URLs.
 */
export function checkApiLinks(outDir: string, origin: string) {
  const targets = new Set<string>()
  const entries = new Set<string>()
  const indexed = new Set<string>()
  const links = new Map<string, string[]>()

  for (const path of globSync('**/*.html', {
    cwd: outDir,
  })) {
    const route = `/${path.replaceAll('\\', '/').replace(/(?:index)?\.html$/, '')}`
    const html = readFileSync(join(outDir, path), 'utf8')
    const pageLinks = readApiLinks(html, new URL(route, origin))

    links.set(route, pageLinks)

    for (const [, tag, id] of html.matchAll(/<(\w+)\b[^>]* id="([^"]+)"/g)) {
      const key = `${route}#${id}`

      targets.add(key)

      if (tag === 'h2' && /^\/(?:zh\/)?api\/./.test(route)) {
        assert.ok(!entries.has(key), `Duplicate API heading: ${key}`)
        entries.add(key)
      }
    }
  }

  for (const [route, pageLinks] of links) {
    for (const key of pageLinks) {
      assert.ok(targets.has(key), `Broken API link: ${route} → ${key}`)

      if (route.endsWith('/api/') && !key.startsWith(`${route}#`)) {
        assert.ok(
          key.startsWith(route) && !indexed.has(key),
          `Unexpected API index link: ${route} → ${key}`,
        )
        indexed.add(key)
      }
    }
  }

  assert.ok(entries.size, 'No API headings found')
  assert.deepEqual(
    indexed,
    entries,
    'API index links must match the rendered API headings',
  )
}
