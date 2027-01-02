import assert from 'node:assert/strict'
import { globSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { compileScript, parse } from 'vue/compiler-sfc'
import { readApiEntries } from '../../../../../docs/.vitepress/apiEntries.ts'
import { packagePaths } from '../../../../../scripts/packages.ts'
import { root } from './fixtures.ts'

export function compileVueExample(
  source: string,
  id: string,
  isScriptOnly = false,
) {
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

export function prepareExampleTypeChecks() {
  prepareApiExampleTypeChecks()
  const files: string[] = []

  for (const [folder, directory] of packagePaths) {
    for (const readme of ['README.md', 'README.zh-CN.md']) {
      const source = readFileSync(join(directory, readme), 'utf8')
      const snippets = [...source.matchAll(/^```(tsx?|vue)\n([\s\S]*?)^```/gm)]

      if (folder === 'create') {
        assert.match(source, /pnpm create @one-touch/)
        continue
      }

      assert.ok(snippets.length > 0, folder + readme)

      for (const [index, match] of snippets.entries()) {
        const [, language, content] = match

        assert.ok(content !== undefined)
        const id = `${folder}-${readme}-${index}`
        const file = `${id}.${language === 'tsx' ? 'tsx' : 'ts'}`

        writeFileSync(
          join(root, file),
          language === 'vue' ? compileVueExample(content, id, true) : content,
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
      compileVueExample(readFileSync(path, 'utf8'), id, true),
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

function prepareApiExampleTypeChecks() {
  const files: string[] = [
    '../../examples/wechat/node_modules/miniprogram-api-typings/index.d.ts',
  ]

  for (const locale of ['en', 'zh'] as const) {
    const folder = locale === 'en' ? 'docs/api' : 'docs/zh/api'

    for (const topic of globSync('*.md', {
      cwd: folder,
      exclude: ['index.md'],
    })) {
      const entries = readApiEntries(
        readFileSync(join(folder, topic), 'utf8'),
        locale,
      )

      assert.ok(entries.length, topic)

      for (const { anchor, example } of entries) {
        const id = `api-${locale}-${topic.slice(0, -3)}-${anchor}`
        const file = `${id}.ts`

        writeFileSync(
          join(root, file),
          example.language === 'vue'
            ? compileVueExample(example.code, id, true)
            : example.code,
        )
        files.push(file)
      }
    }
  }

  // Keep native host declarations separate from the portable README consumers.
  writeFileSync(
    join(root, 'apiExamples.json'),
    JSON.stringify({
      extends: './frameworks.bundler.json',
      compilerOptions: {
        skipLibCheck: true,
        paths: {
          'react-native-*': [
            '../../examples/react-native/node_modules/react-native-*',
          ],
        },
      },
      files,
    }),
  )
}
