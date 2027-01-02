import { execFileSync } from 'node:child_process'
import { mkdirSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { expect, it } from 'vitest'
import { assessRelease, getReleaseRisk } from '../scripts/releaseRisk.ts'
import { createTemporaryDirectory } from './shared/temporaryDirectory.ts'

it('keeps docs, tests, version bumps, type definitions and UI adapters on normal CI', () => {
  const plan = assessRelease('v0.0.2', [
    'docs/zh/develop/release.md',
    'packages/engine/core/tests/input.test.ts',
    'packages/platforms/wechat/package.json',
    'packages/engine/core/src/types.ts',
    'packages/engine/plugin/src/types/events.ts',
    'packages/platforms/wechat/src/types.ts',
    'packages/engine/manager/src/events.d.ts',
    'packages/integrations/react/src/controller.ts',
    'packages/platforms/dom/src/capture.ts',
    'verification/wechat/ios/review.json',
  ])

  expect(plan).toMatchObject({
    risk: 'low',
    devices: false,
    benchmark: false,
  })
})

it.each([
  'packages/engine/recognizers/src/gestures/press/tap.ts',
  'packages/engine/manager/src/composition.ts',
  'packages/engine/physics/src/core.ts',
  'packages/engine/math/tsdown.config.ts',
  'packages/one-touch/src/recognizers.ts',
  'bench/feed.bench.ts',
])('runs benchmarks without devices for %s', file => {
  expect(assessRelease('v0.0.2', [file])).toMatchObject({
    risk: 'medium',
    devices: false,
    benchmark: true,
    medium: [file],
  })
})

it.each([
  'packages/platforms/wechat/src/components/draggable/index.wxml',
  'packages/platforms/wechat/src/instances.ts',
  'packages/platforms/wechat/src/components/drag.wxs',
  'packages/engine/manager/src/lifecycle.ts',
  'packages/platforms/miniprogram/src/game.ts',
  'packages/platforms/miniprogram/transform.wxs',
  'packages/platforms/wechat/tsdown.config.ts',
  'packages/engine/core/src/input/touch.ts',
  'packages/engine/core/src/session.ts',
  'packages/engine/manager/src/dispatch.ts',
  'packages/engine/manager/src/runtime.ts',
  'packages/engine/manager/src/cleanup.ts',
  'packages/engine/recognizers/src/shared/contact.ts',
  'packages/engine/recognizers/src/gestures/movement/pan.ts',
  'packages/engine/math/src/core.ts',
  'examples/wechat/probe.ts',
  'examples/platforms/wechatGame.ts',
  'examples/buildWechat.ts',
])(
  'requires both devices and benchmarks for %s even in a mixed release',
  file => {
    const medium = 'packages/engine/path/src/core.ts'

    expect(assessRelease('v0.0.2', [medium, file, 'README.md'])).toMatchObject({
      risk: 'high',
      devices: true,
      benchmark: true,
      high: [file],
      medium: [medium],
    })
  },
)

it('uses the same diff locally and on tag checkout, including moves and untracked files', () => {
  const { path, cleanup } = createTemporaryDirectory('release-risk-')
  const file = 'packages/engine/core/src/input/touch.ts'
  const fullPath = join(path, file)

  function git(...args: string[]) {
    execFileSync(
      'git',
      [
        '-c',
        'user.name=Release Test',
        '-c',
        'user.email=test@example.org',
        '-c',
        'commit.gpgSign=false',
        '-c',
        'tag.gpgSign=false',
        ...args,
      ],
      {
        cwd: path,
      },
    )
  }

  try {
    git('init', '-q')
    mkdirSync(dirname(fullPath), {
      recursive: true,
    })
    writeFileSync(fullPath, 'original')
    git('add', '.')
    git('commit', '-qm', 'initial')
    expect(getReleaseRisk(path)).toMatchObject({
      baseline: null,
      devices: true,
    })
    git('tag', 'v0.0.9')
    git('tag', 'v0.0.10')
    expect(getReleaseRisk(path).risk).toBe('low')
    writeFileSync(fullPath, 'edited')
    expect(getReleaseRisk(path).high).toStrictEqual([file])
    writeFileSync(fullPath, 'original')
    renameSync(fullPath, join(path, 'moved.ts'))
    git('add', '-A')
    const local = getReleaseRisk(path)

    expect(local.baseline).toBe('v0.0.10')
    expect(local.high).toStrictEqual([file])
    git('commit', '-qm', 'move input')
    git('tag', 'v0.0.11-rc.1')
    git('commit', '--allow-empty', '-qm', 'bump version')
    git('tag', 'v0.0.11')
    expect(getReleaseRisk(path, 'v0.0.11')).toStrictEqual(local)
    expect(getReleaseRisk(path).risk).toBe('low')
    writeFileSync(fullPath, 'new file')
    expect(getReleaseRisk(path).high).toStrictEqual([file])
  } finally {
    cleanup()
  }
})
