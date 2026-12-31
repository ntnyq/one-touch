import assert from 'node:assert/strict'
import { copyFileSync, mkdirSync, symlinkSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import api from './api.json' with { type: 'json' }
import { root } from './fixtures.ts'

const modules = join(root, 'node_modules')

function record(value: unknown): asserts value is Record<string, unknown> {
  assert.ok(
    typeof value === 'object' && value !== null && !Array.isArray(value),
  )
}

const exportsByEntry: Record<string, string[]> = {}

async function check(shouldCheckFrameworks: boolean) {
  const imports: string[] = []
  const loaded = new Map<string, Record<string, unknown>>()

  const filename = shouldCheckFrameworks
    ? 'frameworkConsumer.ts'
    : 'consumer.ts'
  const consumer = join(root, filename)

  copyFileSync(new URL(filename, import.meta.url), consumer)
  imports.push(consumer)

  for (const [name, { values, types }] of Object.entries(api)) {
    if (/\/(react|vue)$/.test(name) !== shouldCheckFrameworks) {
      continue
    }

    const file = join(root, `${name.replaceAll('/', '-')}.mts`)

    writeFileSync(
      file,
      `import { ${values.join(',')} } from '${name}'\nimport type { ${types.join(',')} } from '${name}'\nexport * as entry from '${name}'\n`,
    )
    const module: unknown = await import(pathToFileURL(file).href)

    record(module)
    const entry = module['entry']

    record(entry)
    exportsByEntry[name] = Object.keys(entry).toSorted()
    loaded.set(name, entry)
    imports.push(file)
  }

  for (const [name, entry] of loaded) {
    if (name.startsWith('one-touch/')) {
      const scoped = loaded.get(`@${name}`)

      assert.ok(scoped)

      for (const [key, value] of Object.entries(entry)) {
        assert.equal(value, scoped[key], `${name}.${key}`)
      }
    }
  }

  if (!shouldCheckFrameworks) {
    assert.equal(
      loaded.get('one-touch/core')?.['createSession'],
      loaded.get('one-touch/core')?.['createGesture'],
    )
    assert.equal(
      loaded.get('one-touch')?.['createGesture'],
      loaded.get('one-touch/recognizers')?.['createBasicGesture'],
    )
  }

  writeFileSync(
    join(root, shouldCheckFrameworks ? 'frameworks.json' : 'portable.json'),
    JSON.stringify({
      compilerOptions: {
        module: 'NodeNext',
        target: 'ES2023',
        strict: true,
        exactOptionalPropertyTypes: true,
        types: [],
        lib: shouldCheckFrameworks ? ['ES2023', 'DOM'] : ['ES2023'],
        skipLibCheck: false,
        noEmit: true,
        verbatimModuleSyntax: true,
      },
      files: imports,
    }),
  )
}

await check(false)

for (const peer of ['react', 'vue']) {
  symlinkSync(
    resolve('packages/integrations', peer, 'node_modules', peer),
    join(modules, peer),
    'junction',
  )
}

mkdirSync(join(root, 'node_modules/@types'), {
  recursive: true,
})
symlinkSync(
  resolve('packages/integrations/react/node_modules/@types/react'),
  join(root, 'node_modules/@types/react'),
  'junction',
)
await check(true)
writeFileSync(join(root, 'exports.json'), JSON.stringify(exportsByEntry))
