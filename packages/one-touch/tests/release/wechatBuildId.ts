import { createHash } from 'node:crypto'
import { globSync, readFileSync } from 'node:fs'

export function computeWechatBuildId() {
  const hash = createHash('sha256')
  const files = globSync([
    'packages/{*/*,one-touch}/src/**/*.ts',
    'packages/{*/*,one-touch}/tsdown.config.ts',
    'packages/platforms/miniprogram/transform.wxs',
    'examples/wechat/*.{ts,wxml,wxs}',
    'examples/platforms/{game,wechatGame}.ts',
    'examples/buildWechat.ts',
  ])
    .map(file => file.replaceAll('\\', '/'))
    .toSorted()

  for (const file of files) {
    hash.update(
      JSON.stringify([
        file,
        readFileSync(file, 'utf8').replaceAll('\r\n', '\n'),
      ]),
    )
  }

  return hash.digest('hex')
}
