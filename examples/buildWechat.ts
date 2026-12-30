import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { build } from 'rolldown'
import { computeWechatBuildId } from '../packages/one-touch/tests/release/wechatBuildId.ts'

const buildId = computeWechatBuildId()
const packed = process.argv.includes('--packed')
const output = packed
  ? '.artifacts/release/wechat-projects'
  : 'examples/wechat/dist'
const source = packed ? '.artifacts/release' : 'examples'
const pages = ['index', 'device', 'probe', 'render']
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
      writeFileSync(
        join(dir, 'app.json'),
        JSON.stringify({
          pages: ['index', 'device', 'render'],
          window: {
            navigationBarTitleText: 'OneTouch',
          },
        }),
      )
    } else {
      writeFileSync(
        join(dir, 'game.json'),
        JSON.stringify({
          deviceOrientation: 'portrait',
        }),
      )
    }

    await Promise.all(entries.map(name => buildEntry(dir, name)))
  }),
)

function buildEntry(dir: string, name: string) {
  return build({
    input: resolve(
      source,
      name === 'game' ? 'platforms/wechatGame.ts' : `wechat/${name}.ts`,
    ),
    tsconfig: false,
    transform: {
      target: 'es2018',
      define: {
        WECHAT_BUILD_ID: JSON.stringify(buildId),
      },
    },
    platform: 'neutral',
    onLog(level, log, handler) {
      handler(level === 'warn' ? 'error' : level, log)
    },
    output: {
      file: join(dir, `${name}.js`),
      format: 'cjs',
    },
  })
}

function writeProjectConfig(
  dir: string,
  compileType: (typeof projects)[number][0],
  appid: string | undefined,
) {
  const config = join(dir, 'project.config.json')

  if (!existsSync(config) || appid !== undefined) {
    writeFileSync(
      config,
      JSON.stringify(
        {
          compileType,
          appid: appid ?? 'touristappid',
          projectname: `one-touch-${compileType}`,
          setting: {
            es6: true,
            minified: false,
          },
        },
        null,
        2,
      ),
    )
  }
}
