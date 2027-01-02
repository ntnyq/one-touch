import { readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

export function getPackageSizeBytes(dir: string) {
  let bytes = 0

  for (const file of readdirSync(dir, {
    recursive: true,
    encoding: 'utf8',
  })) {
    const stat = statSync(join(dir, file))

    if (stat.isFile()) {
      bytes += stat.size
    }
  }

  return bytes
}
