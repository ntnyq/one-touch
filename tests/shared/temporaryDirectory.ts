import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export function createTemporaryDirectory(prefix: string) {
  const path = mkdtempSync(join(tmpdir(), prefix))

  function cleanup() {
    rmSync(path, {
      recursive: true,
      force: true,
    })
  }

  return {
    path,
    cleanup,
  }
}
