import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeAll, test } from 'vitest'

beforeAll(() => {
  execFileSync(
    'pnpm',
    [
      '--filter',
      './examples/taro-*',
      '--filter',
      './examples/uni-app',
      'run',
      'build:weapp',
    ],
    {
      stdio: 'inherit',
    },
  )
})

test.each(['taro-react', 'taro-vue', 'uni-app'])(
  'checks the %s WeChat build',
  verifyWechatBuild,
)

function verifyWechatBuild(platform: string) {
  const uni = platform === 'uni-app'
  const dir = join('examples', platform, uni ? 'dist/build/mp-weixin' : 'dist')
  const readBuildFile = (file: string) => readFileSync(join(dir, file), 'utf8')
  const app: unknown = JSON.parse(readBuildFile('app.json'))

  assert.partialDeepStrictEqual(app, {
    pages: ['Surface'],
  })
  assert.doesNotThrow(() => JSON.parse(readBuildFile('Surface.json')))
  assert.ok(readBuildFile('app.js').trim().length > 0)
  const script = readBuildFile('Surface.js')

  if (uni) {
    assert.ok(script.includes('./common/vendor.js'))
    assert.ok(script.includes('.useGestureSurface()'))
    assert.match(
      readBuildFile('common/vendor.js'),
      /exports\.useGestureSurface=.*?onLongPress.*?["']longPress["']/s,
    )
  } else {
    assert.match(script, /longPress/)
  }

  const page = readBuildFile('Surface.wxml')

  if (!uni) {
    assert.ok(page.includes('base.wxml'))
  }

  const template = uni ? page : readBuildFile('base.wxml')

  for (const phase of ['start', 'move', 'end', 'cancel']) {
    assert.ok(template.includes(`bindtouch${phase}=`), `${platform}: ${phase}`)
  }

  const config: unknown = uni
    ? JSON.parse(readBuildFile('project.config.json'))
    : {}

  assert.ok(config !== null && typeof config === 'object')
  writeFileSync(
    join(dir, 'project.config.json'),
    JSON.stringify(
      {
        ...config,
        compileType: 'miniprogram',
        appid: process.env['WECHAT_APP_ID'] ?? 'touristappid',
        projectname: `one-touch-${platform}`,
      },
      null,
      2,
    ),
  )
}
