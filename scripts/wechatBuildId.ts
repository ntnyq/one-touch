import { createHash } from 'node:crypto'
import { globSync, readFileSync } from 'node:fs'

/**
 * Hash sorted source paths and normalized contents for device report matching.
 * @returns Hexadecimal build identifier shared by the example and release checks.
 */
export function computeWechatBuildId() {
  const hash = createHash('sha256')
  const files = globSync([
    'packages/{*/*,one-touch}/src/**/*.ts',
    'packages/{*/*,one-touch}/tsdown.config.ts',
    'packages/platforms/miniprogram/transform.wxs',
    'docs/public/playground/lake.svg',
    'examples/wechat/*.{ts,wxml,wxs,json}',
    'packages/platforms/wechat/src/**/*.wxml',
    'examples/platforms/{game,wechatGame}.ts',
    'examples/buildWechat.ts',
    'examples/bundleExampleEntry.ts',
    'examples/shared/formatTransformMatrix.ts',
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
