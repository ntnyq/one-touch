import { cpSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { getWorkspacePackageEntries } from '../../../../../scripts/packages.ts'

export const root = resolve(
  process.argv.includes('--types')
    ? '.artifacts/release-types'
    : '.artifacts/release',
)
export const archives = getWorkspacePackageEntries().map(
  ({ name, directory }) => {
    return {
      directory,
      name,
      target: join(root, 'node_modules', name),
    }
  },
)

export const entries = [
  'h5/index.ts',
  'h5/interactions.ts',
  'h5/scroll.ts',
  'h5/webgl.ts',
  'wechat/index.ts',
  'wechat/webview.ts',
  'wechat/nested.ts',
  'wechat/coordination.ts',
  'wechat/preview.ts',
  'wechat/trace.ts',
  'wechat/scenario.ts',
  'wechat/presets.ts',
  'wechat/components.ts',
  'wechat/render.ts',
  'wechat/device.ts',
  'wechat/probe.ts',
  'platforms/wechatGame.ts',
  'platforms/douyinGame.ts',
  'platforms/page.ts',
  'taro-react/src/Surface.tsx',
  'vanilla/index.ts',
  'vanilla/renderers.ts',
]

export function copyExampleSources() {
  for (const file of [
    ...entries,
    'h5/bindSurfaceMapping.ts',
    'h5/press.ts',
    'shared/pressSurface.ts',
    'platforms/game.ts',
    'shared/formatTransformMatrix.ts',
    'shared/useGestureSurface.ts',
    'vanilla/mountSurface.ts',
    'wechat/sampling.ts',
    'wechat/panTrace.ts',
  ]) {
    cpSync(join('examples', file), join(root, file))
  }
}
