import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { build } from 'rolldown'
import { test } from 'vitest'
import { entries, root } from './shared/fixtures.ts'
import {
  compileVueExample,
  prepareExampleTypeChecks,
} from './shared/readmes.ts'

test(
  'bundles examples against packed libraries and runs the vanilla assertions',
  verifyPackedExamples,
)

async function verifyPackedExamples() {
  const html = readFileSync('examples/h5/index.html', 'utf8')

  assert.ok(html.includes('<script type="module" src="./index.ts">'))
  assert.ok(!html.includes('type="importmap"'))

  const input = [...entries]

  for (const platform of ['uni-app', 'taro-vue']) {
    const directory = `${platform}/src`
    const filename = `examples/${directory}/Surface.vue`
    const compiled = `${directory}/Surface.ts`

    mkdirSync(join(root, directory), {
      recursive: true,
    })
    input.push(compiled)

    writeFileSync(
      join(root, compiled),
      compileVueExample(readFileSync(filename, 'utf8'), platform),
    )
  }

  await build({
    cwd: root,
    input: Object.fromEntries(
      input.map(file => [
        file.replace(/\.\w+$/, '').replaceAll('/', '-'),
        file,
      ]),
    ),
    tsconfig: false,
    external: [
      'node:assert/strict',
      '@tarojs/components',
      '@tarojs/taro',
      '@dcloudio/uni-app',
      'react',
      'react/jsx-runtime',
      'vue',
    ],
    onLog(level, log, handler) {
      handler(level === 'warn' ? 'error' : level, log)
    },
    output: {
      dir: 'dist',
      format: 'esm',
    },
  })
  execFileSync(process.execPath, [join(root, 'dist/vanilla-index.js')], {
    stdio: 'inherit',
  })
}

test('extracts and compiles bilingual README examples', () => {
  assert.doesNotThrow(prepareExampleTypeChecks)
})
