import assert from 'node:assert/strict'
import { globSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { compileScript, parse } from 'vue/compiler-sfc'
import { packagePaths } from '../../../../scripts/packages.ts'
import { root } from './fixtures.ts'

export function compileVue(source: string, id: string, isScriptOnly = false) {
  const { descriptor, errors } = parse(source, {
    filename: `${id}.vue`,
  })

  assert.deepEqual(errors, [])
  assert.ok(descriptor.template)

  const compiled = compileScript(descriptor, {
    id,
    inlineTemplate: true,
  }).content

  assert.ok(descriptor.scriptSetup)

  return isScriptOnly ? descriptor.scriptSetup.content : compiled
}

export function extractReadmes() {
  const files: string[] = []

  for (const [folder, directory] of packagePaths) {
    for (const readme of ['README.md', 'README.zh-CN.md']) {
      const source = readFileSync(join(directory, readme), 'utf8')
      const snippets = [...source.matchAll(/^```(tsx?|vue)\n([\s\S]*?)^```/gm)]

      assert.ok(snippets.length > 0, folder + readme)

      for (const [index, match] of snippets.entries()) {
        const [, language, content] = match

        assert.ok(content !== undefined)
        const id = `${folder}-${readme}-${index}`
        const file = `${id}.${language === 'tsx' ? 'tsx' : 'ts'}`

        writeFileSync(
          join(root, file),
          language === 'vue' ? compileVue(content, id, true) : content,
        )
        files.push(file)
      }
    }
  }

  // Compile skill templates and check their scripts against the packed Vue entry.
  for (const [index, path] of globSync(
    'skills/one-touch/examples/**/*.vue',
  ).entries()) {
    const id = `skill-vue-${index}`
    const file = `${id}.ts`

    writeFileSync(
      join(root, file),
      compileVue(readFileSync(path, 'utf8'), id, true),
    )
    files.push(file)
  }

  writeFileSync(
    join(root, 'readmes.json'),
    JSON.stringify({
      extends: './frameworks.json',
      compilerOptions: {
        jsx: 'react-jsx',
        types: ['node', 'react'],
      },
      files,
    }),
  )
}
