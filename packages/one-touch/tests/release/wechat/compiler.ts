import { accessSync, constants, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

function getCompilerCandidates() {
  const modulePath = 'app.asar.unpacked/node_modules/wcc-exec'

  if (process.platform === 'darwin') {
    const resources = 'wechatwebdevtools.app/Contents/Resources'

    return ['/Applications', join(homedir(), 'Applications')].map(dir =>
      join(dir, resources, modulePath, 'wcc'),
    )
  }

  if (process.platform === 'win32') {
    const candidates: string[] = []

    for (const root of [
      process.env['ProgramFiles'],
      process.env['ProgramFiles(x86)'],
    ]) {
      if (root !== undefined && root.length > 0) {
        candidates.push(
          join(
            root,
            'Tencent/微信web开发者工具/resources',
            modulePath,
            'wcc.exe',
          ),
          join(
            root,
            'Tencent/微信web开发者工具/code/package.nw/node_modules/wcc-exec/wcc.exe',
          ),
        )
      }
    }

    return candidates
  }

  return []
}

function isExecutable(path: string) {
  try {
    accessSync(path, constants.X_OK)

    return statSync(path).isFile()
  } catch {
    return false
  }
}

export function resolveWechatCompiler(
  configured = process.env['WECHAT_WCC'],
  candidates?: string[],
) {
  const override = configured?.trim() ?? ''

  if (override.length > 0) {
    return override
  }

  return (candidates ?? getCompilerCandidates()).find(isExecutable) ?? ''
}
