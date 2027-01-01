import { inspectRecording } from 'one-touch/devtools'
import type { Recording } from 'one-touch/devtools'
import {
  createInspectorGesture,
  createDefaultPolicy,
  modes,
  pluginNames,
} from './inspectPreset.ts'
import type { Policy } from './inspectPreset.ts'
// oxlint-disable-next-line import/default -- Vite exposes raw TypeScript as a default string.
import presetSource from './inspectPreset.ts?raw'

export const DEFAULT_ADDITIONAL_THRESHOLDS = {
  pinch: 0.02,
  rotate: 3,
  swipe: 0.3,
} as const

export function replayRecording(
  source: string | Recording,
  threshold: number,
  delay: number,
  extra: {
    pinch: number
    rotate: number
    swipe: number
    policy?: Policy | undefined
  } = DEFAULT_ADDITIONAL_THRESHOLDS,
) {
  const policy = extra.policy ?? createDefaultPolicy()

  if (
    ![extra.pinch, extra.rotate, extra.swipe].every(
      n => Number.isFinite(n) && n >= 0,
    )
    || !Number.isFinite(threshold)
    || threshold < 0
    || !Number.isFinite(delay)
    || delay < 0
  ) {
    throw new RangeError('Invalid thresholds')
  }

  validateGesturePolicy(policy)
  const settings = createRecognizerSettings(threshold, delay, extra)
  const payloads: Record<string, unknown>[] = []
  const steps = inspectRecording(source, options =>
    createInspectorGesture(options, settings, policy, payloads),
  )
  let offset = 0
  const recording: Recording = {
    version: 1,
    frames: steps.map(step => step.frame),
  }
  const events = steps.map(step =>
    step.entries
      .filter(entry => entry.kind === 'event')
      .map(entry => [entry.timeStamp, entry.event]),
  )

  return {
    recording,
    settings,
    policy,
    events,
    failures: steps.map(step =>
      step.entries.filter(entry => entry.kind === 'failure'),
    ),
    details: events.map(row => payloads.slice(offset, (offset += row.length))),
  }
}

export function generateReplayTest(run: ReturnType<typeof replayRecording>) {
  return `import { expect, it } from 'vitest'
import { inspectRecording } from 'one-touch/devtools'
${presetSource}

it('replays the recorded gestures', () => {
  const payloads: unknown[] = []
  const steps = inspectRecording(${JSON.stringify(run.recording)}, options =>
    createInspectorGesture(options, ${JSON.stringify(run.settings)}, ${JSON.stringify(run.policy)}, payloads))
  // Browser and Node math functions can differ in the last decimal place.
  const expected = JSON.parse(JSON.stringify(${JSON.stringify(run.details.flat())}),
    (key, value) => typeof value === 'number' && key !== 'id' && key !== 'timeStamp'
      ? expect.closeTo(value, 10) : value)
  expect(JSON.parse(JSON.stringify(payloads))).toEqual(expected)
  expect(steps.map(step => step.entries
    .filter(entry => entry.kind === 'event')
    .map(entry => [entry.timeStamp, entry.event])
  )).toEqual(${JSON.stringify(run.events)})
})
`
}

function createRecognizerSettings(
  threshold: number,
  delay: number,
  extra: { pinch: number; rotate: number; swipe: number },
) {
  return {
    pinch: {
      threshold: extra.pinch,
    },
    rotate: {
      threshold: extra.rotate,
    },
    swipe: {
      velocity: extra.swipe,
    },
    pan: {
      threshold,
    },
    longPress: {
      delay,
    },
  }
}

function validateGesturePolicy(p: Policy) {
  if (
    !modes.includes(p.mode)
    || !pluginNames.includes(p.first)
    || !pluginNames.includes(p.second)
    || p.first === p.second
    || !Array.isArray(p.disabled)
    || !p.disabled.every(name => pluginNames.includes(name))
  ) {
    throw new RangeError('Invalid composition')
  }

  if (
    !Number.isFinite(p.distance)
    || p.distance < 0
    || !['x', 'y'].includes(p.axis)
  ) {
    throw new RangeError('Invalid travel settings')
  }
}
