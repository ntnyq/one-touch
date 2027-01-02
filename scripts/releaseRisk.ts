import { execFileSync } from 'node:child_process'
import { matchesGlob } from 'node:path'
import { WECHAT_BUILD_INPUTS } from './wechatBuildId.ts'

/**
 * Paths that exercise WeChat hosts, session lifetime or the per-frame hot path.
 */
const DEVICE_INPUTS = [
  ...WECHAT_BUILD_INPUTS,
  'packages/platforms/{wechat,miniprogram}/{src/**/*.ts,tsdown.config.ts}',
  'packages/one-touch/src/miniprogram.ts',
  'packages/engine/*/src/**/{touch,input,lifecycle}.ts',
  'packages/engine/core/src/{input/**/*.ts,core.ts,session.ts}',
  'packages/engine/manager/src/{cleanup,clock,core,dispatch,runtime,timing}.ts',
  'packages/engine/math/src/core.ts',
  'packages/engine/recognizers/src/shared/{contact,geometry,motion,multiTouch,pan}.ts',
  'packages/engine/recognizers/src/gestures/{multiTouch,movement/pan}.ts',
]

/**
 * Engine changes outside the device paths still exercise the feed benchmarks.
 */
const BENCHMARK_INPUTS = [
  'packages/engine/*/{src/**/*.ts,tsdown.config.ts}',
  'packages/one-touch/src/{index,core,manager,recognizers,presets,plugin}.ts',
  'bench/{feed.bench,bundle}.ts',
]

/**
 * Dedicated type modules follow the repository's naming convention.
 */
const TYPE_INPUTS = ['**/*.d.ts', '**/src/types.ts', '**/src/types/**/*.ts']

/**
 * Only stable release tags can establish a new comparison baseline.
 */
const RELEASE_TAG = /^v\d+\.\d+\.\d+$/

/**
 * Classify a complete diff, retaining the paths that raised the risk level.
 * @param baseline - Reachable stable tag, or null for incomplete history.
 * @param files - Repository-relative paths including removed and new files.
 * @returns Required checks for the highest risk in the diff.
 */
export function assessRelease(baseline: string | null, files: string[]) {
  const high: string[] = []
  const medium: string[] = []

  for (const file of files) {
    if (TYPE_INPUTS.some(pattern => matchesGlob(file, pattern))) {
      continue
    }

    if (DEVICE_INPUTS.some(pattern => matchesGlob(file, pattern))) {
      high.push(file)
    } else if (BENCHMARK_INPUTS.some(pattern => matchesGlob(file, pattern))) {
      medium.push(file)
    }
  }

  const devices = baseline === null || high.length > 0
  const benchmark = devices || medium.length > 0

  const risk = medium.length > 0 ? 'medium' : 'low'

  return {
    baseline,
    risk: devices ? 'high' : risk,
    devices,
    benchmark,
    high,
    medium,
  }
}

/**
 * Compare the entire candidate with the preceding reachable release. A tag
 * checkout includes its own tag, which must never become its own baseline.
 * @param cwd - Repository root.
 * @param currentTag - Tag being published by Actions, absent before local bump.
 * @returns Combined committed, staged, working tree and untracked changes.
 */
export function getReleaseRisk(cwd: string, currentTag?: string) {
  function git(...args: string[]) {
    return execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
    })
  }

  if (git('rev-parse', '--is-shallow-repository').trim() === 'true') {
    return assessRelease(null, [])
  }

  const baseline = git('tag', '--merged', 'HEAD', '--sort=-version:refname')
    .split(/\r?\n/)
    .find(tag => tag !== currentTag && RELEASE_TAG.test(tag))

  if (baseline === undefined) {
    return assessRelease(null, [])
  }

  // A rename out of a sensitive directory must retain its original path.
  const tracked = git(
    'diff',
    '--name-only',
    '--no-renames',
    '-z',
    `refs/tags/${baseline}`,
    '--',
  )
  const added = git('ls-files', '--others', '--exclude-standard', '-z')
  const paths = new Set((tracked + added).split('\0').filter(Boolean))

  return assessRelease(baseline, [...paths].toSorted())
}
