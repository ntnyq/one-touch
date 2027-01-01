import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { assertRecord, readJsonRecord } from '../scripts/json.ts'
import { computeWechatBuildId } from '../scripts/wechatBuildId.ts'
import { bundleExampleEntry } from './bundleExampleEntry.ts'

const buildId = computeWechatBuildId()
const packed = process.argv.includes('--packed')
const output = packed
  ? '.artifacts/release/wechat-projects'
  : 'examples/wechat/dist'
const source = packed ? '.artifacts/release' : 'examples'
const pages = [
  'index',
  'device',
  'probe',
  'render',
  'components',
  'nested',
  'coordination',
  'preview',
  'trace',
  'presets',
  'scenario',
  'webview',
]
const webViewUrl = process.env['WECHAT_WEBVIEW_URL'] ?? ''

if (webViewUrl && new URL(webViewUrl).protocol !== 'https:') {
  throw new Error('WECHAT_WEBVIEW_URL requires HTTPS')
}

const projects = [
  ['miniprogram', pages, process.env['WECHAT_APP_ID']],
  ['game', ['game'], process.env['WECHAT_GAME_ID']],
] as const

await Promise.all(
  projects.map(async ([compileType, entries, appid]) => {
    const dir = join(output, compileType)

    mkdirSync(dir, {
      recursive: true,
    })
    writeProjectConfig(dir, compileType, appid)

    if (compileType === 'miniprogram') {
      copyWechatComponents(dir)
      await buildWebView()
      writeFileSync(join(dir, 'webview.json'), '{}\n')

      for (const page of pages) {
        copyFileSync(`examples/wechat/${page}.wxml`, join(dir, `${page}.wxml`))
      }

      writeFileSync(
        join(dir, 'device.json'),
        JSON.stringify({
          navigationBarTitleText: '真机回归',
          usingComponents: {
            probe: '/probe',
          },
        }),
      )
      writeFileSync(
        join(dir, 'probe.json'),
        JSON.stringify({
          component: true,
        }),
      )
      copyFileSync(
        'packages/platforms/miniprogram/transform.wxs',
        join(dir, 'transform.wxs'),
      )
      copyFileSync('examples/wechat/drag.wxs', join(dir, 'drag.wxs'))
      writeFileSync(join(dir, 'render.json'), '{}\n')
      writeFileSync(join(dir, 'index.json'), '{}\n')
      writeFileSync(join(dir, 'app.js'), 'App({})\n')
      writeAppConfig(dir)
    } else {
      writeFileSync(
        join(dir, 'game.json'),
        JSON.stringify({
          deviceOrientation: 'portrait',
        }),
      )
    }

    await Promise.all(entries.map(name => buildWechatEntry(dir, name)))

    if (compileType === 'miniprogram') {
      copySkylinePage(dir)
    }
  }),
)

async function buildWebView() {
  const dir = join(output, 'webview')
  const html = readFileSync('examples/h5/index.html', 'utf8')
    .replace(/<nav>.*?<\/nav>/s, '')
    .replace('./index.ts', './index.js')

  mkdirSync(dir, {
    recursive: true,
  })
  writeFileSync(join(dir, 'index.html'), html)
  await bundleExampleEntry({
    input: resolve(source, 'h5/index.ts'),
    tsconfig: false,
    file: join(dir, 'index.js'),
    format: 'esm',
  })
}

function buildWechatEntry(dir: string, name: string) {
  return bundleExampleEntry({
    input: resolve(
      source,
      name === 'game' ? 'platforms/wechatGame.ts' : `wechat/${name}.ts`,
    ),
    tsconfig: false,
    define: {
      WECHAT_WEBVIEW_URL: JSON.stringify(webViewUrl),
      WECHAT_BUILD_ID: JSON.stringify(buildId),
    },
    file: join(dir, `${name}.js`),
    format: 'cjs',
  })
}

function writeProjectConfig(
  dir: string,
  compileType: (typeof projects)[number][0],
  appid: string | undefined,
) {
  const config = join(dir, 'project.config.json')

  const project: Record<string, unknown> = existsSync(config)
    ? readJsonRecord(config)
    : {
        compileType,
        appid: 'touristappid',
        projectname: `one-touch-${compileType}`,
        setting: {
          es6: true,
          minified: false,
        },
      }

  if (appid !== undefined) {
    project['appid'] = appid
  }

  if (compileType === 'miniprogram') {
    const setting = project['setting'] ?? {}

    assertRecord(setting, config)
    setting['compileWorklet'] = true
    project['setting'] = setting
  }

  writeFileSync(config, JSON.stringify(project, null, 2))
}

function copyWechatComponents(dir: string) {
  const components = packed
    ? join(source, 'node_modules/@one-touch/wechat')
    : 'packages/platforms/wechat'

  cpSync(
    join(components, 'dist/miniprogram'),
    join(dir, 'miniprogram_npm/@one-touch/wechat'),
    {
      recursive: true,
    },
  )
  copyFileSync(
    'examples/wechat/coordination.json',
    join(dir, 'coordination.json'),
  )
  copyFileSync('examples/wechat/preview.json', join(dir, 'preview.json'))

  for (const page of ['trace', 'presets', 'scenario']) {
    copyFileSync(`examples/wechat/${page}.json`, join(dir, `${page}.json`))
  }

  for (const file of ['lake.svg', 'coast.svg', 'night.svg']) {
    copyFileSync(join('docs/public/playground', file), join(dir, file))
  }

  copyFileSync('examples/wechat/nested.json', join(dir, 'nested.json'))
  copyFileSync('examples/wechat/skyline.json', join(dir, 'skyline.json'))
  copyFileSync('examples/wechat/components.json', join(dir, 'components.json'))
}

function copySkylinePage(dir: string) {
  for (const extension of ['js', 'wxml']) {
    copyFileSync(
      join(dir, `components.${extension}`),
      join(dir, `skyline.${extension}`),
    )
  }
}

function writeAppConfig(dir: string) {
  const routes = pages.filter(page => page !== 'probe')

  writeFileSync(
    join(dir, 'app.json'),
    JSON.stringify({
      pages: [...routes, 'skyline'],
      lazyCodeLoading: 'requiredComponents',
      window: {
        navigationBarTitleText: 'OneTouch',
      },
    }),
  )
}
