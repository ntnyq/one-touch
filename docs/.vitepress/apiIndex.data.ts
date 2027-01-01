import { readFileSync } from 'node:fs'
import { defineLoader } from 'vitepress'
import { apiGroups } from './api.ts'
import { readApiEntries } from './apiEntries.ts'

/**
 * Build searchable entries from the same pages that readers navigate to.
 * @param path - Locale-independent topic filename without the extension.
 * @returns Display names and bilingual keywords, including exact import paths.
 */
function loadTopic(path: string) {
  const english = readApiEntries(
    readFileSync(new URL(`../api/${path}.md`, import.meta.url), 'utf8'),
    'en',
  )
  const chinese = readApiEntries(
    readFileSync(new URL(`../zh/api/${path}.md`, import.meta.url), 'utf8'),
    'zh',
  )

  if (
    !english.length
    || english.length !== chinese.length
    || english.some(
      ({ name, anchor }, index) =>
        name !== chinese[index]?.name || anchor !== chinese[index]?.anchor,
    )
  ) {
    throw new Error(`API outlines differ or are empty in ${path}.md`)
  }

  return english.map(({ name, anchor, imports, summary }, index) => ({
    name,
    anchor,
    keywords: [anchor, ...imports, summary, chinese[index]?.summary].join(' '),
  }))
}

/**
 * Append entries without importing filesystem access into the client.
 * @returns Sections in sidebar order.
 */
function loadIndex() {
  return apiGroups.map(({ en, zh, pages }) => ({
    en,
    zh,
    pages: pages.map(page => ({
      path: page.path,
      en: page.en,
      zh: page.zh,
      entries: loadTopic(page.path),
    })),
  }))
}

/**
 * VitePress replaces this export with the serialized build result.
 */
declare const data: ReturnType<typeof loadIndex>
export { data }

export default defineLoader({
  watch: ['../api/*.md', '../zh/api/*.md'],
  load: loadIndex,
})
