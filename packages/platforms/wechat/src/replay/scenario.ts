import {
  REPLAY_PHASE,
  SCENARIO_STEP,
  TOUCH_EVENT,
  VIEW_DEFAULTS,
} from '../constants.ts'
import type { Member, Result } from '../group/members.ts'
import { createStream } from '../group/stream.ts'
import type { Engine, Surface, View, TransformOptions } from '../types.ts'
import { readFrames } from './frames.ts'
import type { ReplaySource } from './frames.ts'
import { createTarget } from './scenarioTarget.ts'
import type { ScenarioStep } from './scenarioTarget.ts'

/**
 * Target key for a scenario replayed on a single surface.
 */
const DEFAULT_SCENARIO_TARGET = 'self'

/**
 * Limit memory used by snapshots of all selected members during one scenario.
 */
const MAX_SCENARIO_SAMPLES = 100000

/**
 * A snapshot includes all selected members after each input, command or timer sample.
 */
type Snapshot = {
  timeStamp: number
  type: string
  views: Record<string, View>
  accepted?: string[]
  failed?: string[]
  result?: Result
}

/**
 * Iterate over release endpoints as well as fixed ticks so short waits preserve exact positions.
 * @param targets - Detached components indexed by gesture identifier.
 * @param interval - Time between animation samples in milliseconds.
 * @returns A virtual clock and recorder that also samples animation endpoints.
 */
function createTimeline(
  targets: Map<string, ReturnType<typeof createTarget>>,
  interval: number,
) {
  if (!Number.isFinite(interval) || interval < 1) {
    throw new RangeError('Invalid scenario interval')
  }

  const samples: Snapshot[] = []
  let timeStamp = 0
  const entries = [...targets]

  function record(type: string, detail: Partial<Snapshot> = {}) {
    const views = Object.fromEntries(
      entries.map(([key, target]) => [
        key,
        {
          ...target.member.getTransform(),
        },
      ]),
    )

    if (samples.length >= MAX_SCENARIO_SAMPLES) {
      throw new RangeError('Scenario sample limit exceeded')
    }

    samples.push({
      ...detail,
      type,
      timeStamp,
      views,
    })
  }

  function wait(ms: number) {
    if (
      !Number.isFinite(ms)
      || ms < 0
      || timeStamp + ms > Number.MAX_SAFE_INTEGER
    ) {
      throw new RangeError('Invalid scenario duration')
    }

    const end = timeStamp + ms

    while (timeStamp < end) {
      const remaining = Math.min(
        ...entries.map(([, target]) => target.remaining()),
      )

      if (remaining === Infinity) {
        timeStamp = end
        break
      }

      const delta = Math.min(interval, remaining, end - timeStamp)

      timeStamp += delta
      const results = entries.map(([, target]) => target.sample(delta))
      const done = results.includes(true)

      record(done ? REPLAY_PHASE.settle : REPLAY_PHASE.animation)
    }
  }

  return {
    samples,
    record,
    wait,
    now: () => timeStamp,
  }
}

/**
 * Run isolated component or group input against a single virtual clock.
 * @param engine - Motion engine shared by live input and replay.
 * @param sources - Single surface or group indexed by gesture identifier.
 * @param steps - Input, commands and waits in execution order.
 * @param options - Sampling interval in milliseconds and optional transform overrides.
 * @returns Ordered snapshots of all targets on the same timeline.
 */
export function runScenario(
  engine: Engine,
  sources: Map<string, Surface> | Surface,
  steps: readonly ScenarioStep[],
  options: { frameInterval?: number; overrides?: TransformOptions } = {},
) {
  const group = sources instanceof Map
  const inputs = group ? sources : new Map([[DEFAULT_SCENARIO_TARGET, sources]])
  const targets = new Map(
    [...inputs].map(([key, source]) => [
      key,
      createTarget(engine, source, options.overrides ?? {}),
    ]),
  )
  const timeline = createTimeline(
    targets,
    options.frameInterval ?? VIEW_DEFAULTS.moveInterval,
  )

  const input = createScenarioInput(engine, targets, timeline, group)

  executeSteps(steps, targets, input, timeline)

  return timeline.samples
}

/**
 * Group arbitration runs on cloned members with a shared tap history.
 * @param engine - Motion engine shared by live input and replay.
 * @param targets - Detached components indexed by gesture identifier.
 * @param timeline - Shared virtual clock and sample recorder.
 * @param group - Whether to arbitrate contacts across the targets.
 * @returns Operations to deliver touch frames and discard the current stream.
 */
function createScenarioInput(
  engine: Engine,
  targets: Map<string, ReturnType<typeof createTarget>>,
  timeline: ReturnType<typeof createTimeline>,
  group: boolean,
) {
  const { record, wait, now } = timeline
  const members = new Set([...targets.values()].map(target => target.member))
  const taps = new WeakMap<Member, { revision: number; tap: unknown }>()
  let stream: ReturnType<typeof createStream> | undefined

  function touch(source: ReplaySource) {
    const frames = readFrames(source)
    const start = now()

    for (const input of frames) {
      wait(start + input.timeStamp - now())
      const event = {
        ...input,
        timeStamp: now(),
      }

      if (!group) {
        record(event.type, {
          result: targets.get(DEFAULT_SCENARIO_TARGET)?.touch(event),
        })
        continue
      }

      stream ??= createStream(engine, members, true, taps)
      const { accepted, failed } = stream(event)

      record(event.type, {
        accepted,
        failed,
      })

      if (!event.touches.length || event.type === TOUCH_EVENT.cancel) {
        stream = undefined
      }
    }
  }

  return {
    touch,
    clear() {
      stream = undefined
    },
  }
}

/**
 * Keep one chronological sample stream across all mounted targets.
 * @param steps - Scenario operations in execution order.
 * @param targets - Detached components indexed by gesture identifier.
 * @param input - Touch dispatcher for the current scenario.
 * @param timeline - Shared virtual clock and sample recorder.
 */
function executeSteps(
  steps: readonly ScenarioStep[],
  targets: Map<string, ReturnType<typeof createTarget>>,
  input: ReturnType<typeof createScenarioInput>,
  timeline: ReturnType<typeof createTimeline>,
) {
  const { record, wait } = timeline

  for (const step of steps) {
    if (step.type === SCENARIO_STEP.touch) {
      input.touch(step.frames)
      continue
    }

    if (step.type === SCENARIO_STEP.wait) {
      wait(step.duration)
    } else if (step.type === SCENARIO_STEP.command) {
      const target = targets.get(step.target ?? DEFAULT_SCENARIO_TARGET)

      if (!target) {
        throw new RangeError('Unknown scenario target')
      }

      target.command(step)
    } else {
      input.clear()

      for (const target of targets.values()) {
        target.lifecycle(step)
      }
    }

    record(step.type === SCENARIO_STEP.command ? step.name : step.type)
  }
}
