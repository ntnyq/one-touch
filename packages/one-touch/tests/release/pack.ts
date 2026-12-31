import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { archiveDigest, archiveName } from '../../../../scripts/archives.ts'
import manifest from '../../package.json' with { type: 'json' }
import { archives, root, copyExamples } from './fixtures.ts'

export default function setup() {
  rmSync(root, {
    recursive: true,
    force: true,
  })
  mkdirSync(root, {
    recursive: true,
  })
  execFileSync(
    'pnpm',
    [
      '--filter',
      './packages/**',
      '-r',
      'pack',
      '--ignore-scripts',
      '--pack-destination',
      root,
    ],
    {
      stdio: ['ignore', 'ignore', 'inherit'],
    },
  )

  for (const { name, target } of archives) {
    const archive = archiveName(name, manifest.version)

    writeFileSync(
      join(root, `${archive}.sha256`),
      archiveDigest(join(root, archive)),
    )
    mkdirSync(target, {
      recursive: true,
    })
    execFileSync('tar', [
      '-xzf',
      join(root, archive),
      '--strip-components=1',
      '-C',
      target,
    ])
  }

  writeFileSync(join(root, 'package.json'), '{"type":"module","private":true}')
  copyExamples()
}
