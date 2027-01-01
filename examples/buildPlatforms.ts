import { cp, mkdir, writeFile } from 'node:fs/promises'
import { bundleExampleEntry } from './bundleExampleEntry.ts'

const PLATFORM_SOURCE_DIR = 'examples/platforms'
const PLATFORM_OUTPUT_DIR = `${PLATFORM_SOURCE_DIR}/dist`
const UNI_APP_X_OUTPUT_DIR = `${PLATFORM_OUTPUT_DIR}/uni-app-x`
const UNI_APP_X_WEBVIEW_DIR = `${UNI_APP_X_OUTPUT_DIR}/hybrid/html`
const DOUYIN_GAME_OUTPUT_DIR = `${PLATFORM_OUTPUT_DIR}/douyin-game`

const UNI_APP_X_WEBVIEW_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>One Touch · uni-app x WebView</title>
  </head>
  <body>
    Ready
    <script src="gesture.js"></script>
  </body>
</html>
`

const MINI_PROGRAM_TARGETS = [
  ['douyin', 'ttml'],
  ['alipay', 'axml'],
  ['kuaishou', 'ksml'],
  ['baidu', 'swan'],
] as const

await ensureDir(PLATFORM_OUTPUT_DIR)
await Promise.all([
  ...MINI_PROGRAM_TARGETS.map(buildMiniProgram),
  buildUniAppX(),
  buildDouyinGame(),
  buildArkUI(),
  cp(
    `${PLATFORM_SOURCE_DIR}/phaser.html`,
    `${PLATFORM_OUTPUT_DIR}/phaser.html`,
  ),
  bundleExampleEntry({
    input: `${PLATFORM_SOURCE_DIR}/engines.ts`,
    file: `${PLATFORM_OUTPUT_DIR}/engines.js`,
    format: 'esm',
  }),
])

async function buildMiniProgram([
  host,
  extension,
]: (typeof MINI_PROGRAM_TARGETS)[number]) {
  const dir = `${PLATFORM_OUTPUT_DIR}/${host}`

  await ensureDir(dir)
  await Promise.all([
    cp(
      `${PLATFORM_SOURCE_DIR}/index.${extension}`,
      `${dir}/index.${extension}`,
    ),
    writeFile(`${dir}/app.js`, 'App({})\n'),
    writeJson(`${dir}/app.json`, {
      pages: ['index'],
    }),
    writeJson(`${dir}/index.json`, {}),
    bundlePlatformEntry('native', `${dir}/index.js`),
  ])
}

async function buildUniAppX() {
  // Create the shared parent before copying the template and creating the WebView directory in parallel.
  await ensureDir(UNI_APP_X_OUTPUT_DIR)
  await Promise.all([
    cp(`${PLATFORM_SOURCE_DIR}/uni-app-x`, UNI_APP_X_OUTPUT_DIR, {
      recursive: true,
    }),
    ensureDir(UNI_APP_X_WEBVIEW_DIR),
  ])
  await Promise.all([
    cp(
      'packages/platforms/miniprogram/native.uts',
      `${UNI_APP_X_OUTPUT_DIR}/pages/native.uts`,
    ),
    writeFile(`${UNI_APP_X_WEBVIEW_DIR}/index.html`, UNI_APP_X_WEBVIEW_HTML),
    bundlePlatformEntry('webview', `${UNI_APP_X_WEBVIEW_DIR}/gesture.js`),
  ])
}

async function buildDouyinGame() {
  await ensureDir(DOUYIN_GAME_OUTPUT_DIR)
  await Promise.all([
    writeJson(`${DOUYIN_GAME_OUTPUT_DIR}/game.json`, {
      deviceOrientation: 'portrait',
    }),
    bundlePlatformEntry('douyinGame', `${DOUYIN_GAME_OUTPUT_DIR}/game.js`),
  ])
}

async function buildArkUI() {
  const dir = `${PLATFORM_OUTPUT_DIR}/arkui`

  await cp(`${PLATFORM_SOURCE_DIR}/arkui`, dir, {
    recursive: true,
  })
  await bundleExampleEntry({
    input: `${PLATFORM_SOURCE_DIR}/arkui.ts`,
    file: `${dir}/gesture.js`,
    format: 'esm',
  })
}

function ensureDir(dir: string) {
  return mkdir(dir, {
    recursive: true,
  })
}

function writeJson(file: string, data: Record<string, unknown>) {
  return writeFile(file, `${JSON.stringify(data, null, 2)}\n`)
}

function bundlePlatformEntry(entry: string, file: string) {
  return bundleExampleEntry({
    input: `${PLATFORM_SOURCE_DIR}/${entry}.ts`,
    format: 'iife',
    file,
  })
}
