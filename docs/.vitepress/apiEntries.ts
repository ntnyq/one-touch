import assert from 'node:assert/strict'

/**
 * Read one indented fence without including Markdown list indentation.
 * @param section - Markdown below the API heading.
 * @param label - Localized list item that introduces the fence.
 * @returns The fence language and its source code.
 */
function readCodeBlock(section: string, label: string) {
  const block = section.split(`- **${label}**\n\n`)[1]

  assert.ok(
    block !== undefined && block !== '',
    `Missing ${label} for ${section.split('\n')[0]}`,
  )
  const match = block.match(/^  ```(ts|vue)\n([\s\S]*?)\n  ```(?:\n|$)/)

  assert.ok(match, `Missing ${label} fence for ${section.split('\n')[0]}`)
  const [, language, code] = match

  assert.ok(language !== undefined && code !== undefined)
  assert.ok(code.trim(), `Empty ${label} for ${section.split('\n')[0]}`)

  return {
    language,
    code: code.replace(/^  /gm, ''),
  }
}

/**
 * Read the same sections for search, contract tests and example compilation.
 * @param source - Markdown for a single API topic.
 * @param locale - Language of section labels in the reference.
 * @returns Entries in page outline order.
 */
export function readApiEntries(source: string, locale: 'en' | 'zh') {
  const zh = locale === 'zh'
  const importLabel = zh ? '- **导入** ' : '- **Import** '

  return source
    .replaceAll('\r\n', '\n')
    .split(/^## /m)
    .slice(1)
    .map(section => {
      const heading = /^([\w]+(?:\(\))?) \{#([\w-]+)\}$/m.exec(section)
      const name = heading?.[1]
      const anchor = heading?.[2]
      const paths = section
        .split(importLabel)[1]
        ?.split('\n')[0]
        ?.match(/`[^`]+`/g)
      const summary = section.split('\n\n')[1]?.trim()
      const signature = readCodeBlock(section, zh ? '类型' : 'Type')
      const example = readCodeBlock(section, zh ? '示例' : 'Example')
      const file =
        /\[(?:Source|源码)\]\(https:\/\/github\.com\/ntnyq\/one-touch\/blob\/main\/(packages\/[^)]+)\)/.exec(
          section,
        )?.[1]

      assert.ok(
        name !== undefined,
        `Invalid API heading: ${section.split('\n')[0]}`,
      )
      assert.ok(anchor !== undefined, `Missing anchor for ${name}`)
      assert.ok(paths, `Missing import paths for ${name}`)
      assert.ok(
        summary !== undefined && !/^(?:$|- )/.test(summary),
        `Missing summary for ${name}`,
      )
      assert.ok(file !== undefined, `Missing source link for ${name}`)
      assert.equal(signature.language, 'ts', name)

      return {
        name,
        anchor,
        imports: paths.map(path => path.slice(1, -1)),
        summary,
        signature: signature.code,
        example,
        file,
      }
    })
}
