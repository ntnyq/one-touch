import { cpSync, mkdirSync, writeFileSync } from 'node:fs'
import { build } from 'rolldown'

const root = 'examples/platforms'
const output = `${root}/dist`

const hosts = [
  ['kuaishou', 'ksml'],
  ['baidu', 'swan'],
] as const

await Promise.all(
  hosts.map(async ([host, extension]) => {
    const dir = `${output}/${host}`

    mkdirSync(dir, {
      recursive: true,
    })
    cpSync(`${root}/index.${extension}`, `${dir}/index.${extension}`)
    writeFileSync(`${dir}/app.js`, 'App({})\n')
    writeFileSync(
      `${dir}/app.json`,
      JSON.stringify({
        pages: ['index'],
      }),
    )
    writeFileSync(`${dir}/index.json`, '{}\n')
    await bundle('native', `${dir}/index.js`)
  }),
)

const app = `${output}/uni-app-x`

cpSync(`${root}/uni-app-x`, app, {
  recursive: true,
})
cpSync('packages/platforms/miniprogram/native.uts', `${app}/pages/native.uts`)
const web = `${app}/hybrid/html`

mkdirSync(web, {
  recursive: true,
})
writeFileSync(
  `${web}/index.html`,
  '<!doctype html><meta name="viewport" content="width=device-width"><body>Ready<script src="gesture.js"></script></body>',
)
await bundle('webview', `${web}/gesture.js`)

async function bundle(entry: string, file: string) {
  await build({
    input: `${root}/${entry}.ts`,
    platform: 'neutral',
    transform: {
      target: 'es2018',
    },
    output: {
      format: 'iife',
      file,
    },
    onLog(level, log, handler) {
      handler(level === 'warn' ? 'error' : level, log)
    },
  })
}
