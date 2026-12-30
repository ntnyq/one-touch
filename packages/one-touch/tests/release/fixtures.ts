import { cpSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { packagePaths } from '../../../../scripts/packages.ts'

export const root = resolve(
  process.argv.includes('--types')
    ? '.artifacts/release-types'
    : '.artifacts/release',
)
export const archives = Array.from(packagePaths, ([folder, directory]) => {
  const name = folder === 'one-touch' ? folder : `@one-touch/${folder}`

  return {
    directory,
    name,
    target: join(root, 'node_modules', name),
  }
})

export const entries = [
  'h5/index.ts',
  'wechat/index.ts',
  'wechat/render.ts',
  'wechat/device.ts',
  'wechat/probe.ts',
  'platforms/wechatGame.ts',
  'platforms/page.ts',
  'taro-react/src/Surface.tsx',
  'vanilla/index.ts',
]

export function copyExamples() {
  for (const file of [...entries, 'wechat/sampling.ts', 'platforms/game.ts']) {
    cpSync(join('examples', file), join(root, file))
  }
}
