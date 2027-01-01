import assert from 'node:assert/strict'
import { copyFileSync, mkdirSync, symlinkSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { assertRecord } from '../../../../../scripts/json.ts'
import { api } from './api.ts'
import { root } from './fixtures.ts'

const modules = join(root, 'node_modules')

const exportsByEntry: Record<string, string[]> = {}

async function verifyEntryImports(shouldCheckFrameworks: boolean) {
  const imports: string[] = []
  const loaded = new Map<string, Record<string, unknown>>()

  const filename = shouldCheckFrameworks
    ? 'frameworkConsumer.ts'
    : 'consumer.ts'
  const consumer = join(root, filename)

  copyFileSync(new URL(filename, import.meta.url), consumer)
  imports.push(consumer)

  for (const [name, { values, types }] of Object.entries(api)) {
    if (
      /\/(angular|react|vue|react-native|solid|svelte)$/.test(name)
      !== shouldCheckFrameworks
    ) {
      continue
    }

    const file = join(root, `${name.replaceAll('/', '-')}.mts`)

    writeFileSync(
      file,
      `import { ${values.join(',')} } from '${name}'\nimport type { ${types.join(',')} } from '${name}'\nexport * as entry from '${name}'\n`,
    )
    const module: unknown = await import(pathToFileURL(file).href)

    assertRecord(module)
    const entry = module['entry']

    assertRecord(entry)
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
    for (const name of ['one-touch/core', '@one-touch/core']) {
      const core = loaded.get(name)

      assert.ok(core)
      assert.equal(typeof core['createSession'], 'function')
      assert.equal(Object.hasOwn(core, 'createGesture'), false)
    }

    for (const name of ['one-touch/plugin', '@one-touch/plugin']) {
      const plugin = loaded.get(name)

      assert.ok(plugin)
      assert.equal(typeof plugin['definePlugin'], 'function')
      assert.equal(Object.hasOwn(plugin, 'defineRecognizer'), false)
    }

    assert.equal(
      loaded.get('one-touch')?.['createGesture'],
      loaded.get('one-touch/recognizers')?.['createBasicGesture'],
    )
  }

  const project = shouldCheckFrameworks ? 'frameworks' : 'portable'

  writeFileSync(
    join(root, `${project}.json`),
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
  writeFileSync(
    join(root, `${project}.bundler.json`),
    JSON.stringify({
      extends: `./${project}.json`,
      compilerOptions: {
        module: 'ESNext',
        moduleResolution: 'Bundler',
      },
    }),
  )
}

await verifyEntryImports(false)

mkdirSync(join(modules, '@angular'), {
  recursive: true,
})

for (const [folder, peer] of Object.entries({
  angular: '@angular/core',
  react: 'react',
  vue: 'vue',
  solid: 'solid-js',
  svelte: 'svelte',
})) {
  symlinkSync(
    resolve('packages/integrations', folder, 'node_modules', peer),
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
// Node loads partially compiled directives without the Angular application linker.
const angular = createRequire(
  resolve('packages/integrations/angular/package.json'),
)

await import(pathToFileURL(angular.resolve('@angular/compiler')).href)
await verifyEntryImports(true)
writeFileSync(join(root, 'exports.json'), JSON.stringify(exportsByEntry))
