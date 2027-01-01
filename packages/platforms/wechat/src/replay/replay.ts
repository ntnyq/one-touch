import {
  MOTION,
  REPLAY_PHASE,
  SCROLL_AXIS,
  VIEW_DEFAULTS,
} from '../constants.ts'
import { getGesture } from '../options.ts'
import type {
  Decision,
  Engine,
  Handoff,
  Motion,
  Plan,
  Surface,
  Swipe,
  Touch,
  View,
} from '../types.ts'
import { readFrames } from './frames.ts'
import type { ReplaySource } from './frames.ts'
import { runScenario } from './scenario.ts'
import type { ScenarioStep } from './scenarioTarget.ts'

/**
 * Replay is synchronous. The frame interval controls only release sampling.
 */
export type Options = {
  /**
   * Override the motion selected on this component.
   */
  gesture?: Motion
  /**
   * Append release samples up to the next contact.
   * @default false
   */
  includeAnimation?: boolean
  /**
   * Include recognition decisions and displacement allocation.
   * @default false
   */
  includeDecisions?: boolean
  /**
   * Release sampling interval in milliseconds, at least one.
   * @default 16
   */
  frameInterval?: number
}

/**
 * Stateful input fields maintained by the same transform engine used in WXS.
 */
type Cursor = { view?: View; axis?: string }

/**
 * One input or synthetic animation frame. All coordinates are client pixels.
 */
export type Sample = {
  /**
   * Input or interpolated release time in milliseconds.
   */
  timeStamp: number
  /**
   * Native touch phase, animation tick or final settle.
   */
  type: string
  /**
   * Transform produced by the recognizer or release sampler.
   */
  view?: View | undefined
  /**
   * Recognition outcome when diagnostics are requested.
   */
  decision?: Decision | undefined
  /**
   * Release details for a recognized swipe.
   */
  swipe?: Swipe | undefined
  /**
   * Residual displacement available to a parent.
   */
  handoff?: Handoff | undefined
  /**
   * Reported or configured axis when diagnostics are enabled.
   */
  axis?: string | undefined
  /**
   * Change in translation during this frame, in pixels.
   */
  consumed?: { x: number; y: number }
  /**
   * Displacement passed to another consumer, in pixels.
   */
  remaining?: { x: number; y: number }
  /**
   * Whether the native motion ended through cancellation.
   */
  cancelled?: boolean | undefined
}

/**
 * Sample through the exact endpoint or up to the next touch, whichever comes first.
 * Relative elapsed time avoids accumulating timer drift between sessions.
 * @param engine - Motion engine shared by live input and replay.
 * @param plan - Release starting at the input frame.
 * @param timing - Start, cutoff and sampling interval in milliseconds.
 * @returns Animation samples including the final settle if the plan completes.
 */
function sampleRelease(
  engine: Engine,
  plan: Plan,
  {
    start,
    until,
    interval,
  }: { start: number; until: number; interval: number },
) {
  const duration = Math.min(plan.duration, Math.max(0, until - start))
  const frames: (Sample & { view: View })[] = []

  for (let step = 1; step <= Math.ceil(duration / interval); step++) {
    const elapsed = Math.min(duration, step * interval)

    frames.push({
      type:
        elapsed === plan.duration
          ? REPLAY_PHASE.settle
          : REPLAY_PHASE.animation,
      timeStamp: start + elapsed,
      view: engine.sample(plan, elapsed),
    })
  }

  return frames
}

/**
 * Include input allocation and activation decisions only when requested.
 * @param cursor - Recognition state after processing the input.
 * @param before - Transform immediately before the input.
 * @param handoff - Residual movement passed to another consumer.
 * @param fixed - Configured axis when the cursor has no axis lock.
 * @returns Effective axis and consumed and remaining displacement in pixels.
 */
function describe(
  cursor: Cursor,
  before: View,
  handoff?: Handoff,
  fixed?: string,
) {
  const view = cursor.view ?? before
  const axis = cursor.axis === '' ? undefined : cursor.axis

  return {
    axis: handoff?.axis ?? axis ?? fixed,
    consumed: {
      x: view.x - before.x,
      y: view.y - before.y,
    },
    remaining: {
      x: handoff?.axis === SCROLL_AXIS.x ? handoff.delta : 0,
      y: handoff?.axis === SCROLL_AXIS.y ? handoff.delta : 0,
    },
  }
}

/**
 * Keep the optional diagnostic fields separate from ordinary motion samples.
 * @param frame - Recorded touch frame.
 * @param result - Recognition result for the current input.
 * @param diagnostics - Optional cursor, previous view and configured axis.
 * @returns Replay sample with diagnostics when requested.
 */
function inputSample(
  frame: Touch,
  result: ReturnType<Engine['advance']>,
  diagnostics?: { cursor: Cursor; before: View; fixed: string | undefined },
): Sample {
  const sample: Sample = {
    type: frame.type,
    timeStamp: frame.timeStamp,
  }

  if (result && 'swipe' in result) {
    sample.swipe = result.swipe

    return sample
  }

  sample.handoff = result?.handoff

  if (result && 'view' in result) {
    sample.view = result.view
    sample.cancelled = result.cancelled
  }

  if (diagnostics) {
    const { cursor, before, fixed } = diagnostics

    sample.decision = result?.decision
    Object.assign(sample, describe(cursor, before, sample.handoff, fixed))
  }

  return sample
}

/**
 * Check options before allocating the replay cursor.
 * @param host - Mounted surface that owns the motion state.
 * @param options - Overrides for this replay.
 * @returns Resolved gesture, axis and sampling interval in milliseconds.
 */
function settings(host: Surface, options: Options) {
  const { axis } = host.data
  const fixed =
    axis === SCROLL_AXIS.x || axis === SCROLL_AXIS.y ? axis : undefined
  const gesture = options.gesture ?? getGesture(host)
  const interval = options.frameInterval ?? VIEW_DEFAULTS.moveInterval

  if (
    !Object.values(MOTION).includes(gesture)
    || (host.data.dragOnly && gesture !== MOTION.pan)
  ) {
    throw new RangeError('Unsupported replay gesture')
  }

  if (!Number.isFinite(interval) || interval < 1) {
    throw new RangeError('Invalid replay interval')
  }

  return {
    gesture,
    fixed,
    interval,
  }
}

/**
 * Some native engines include an undefined plan on ordinary move frames.
 * @param result - Recognition result for the current input.
 * @returns The pending release plan, or undefined for input without a release.
 */
function releasePlan(result: ReturnType<Engine['advance']>) {
  return result && 'plan' in result ? result.plan : undefined
}

/**
 * Run a trace on a detached cursor. No timer, listener or rendered view is shared.
 * @param engine - Motion engine shared by live input and replay.
 * @param host - Mounted surface that owns the motion state.
 * @param source - Recorded input frames.
 * @param options - Overrides for this replay.
 * @returns Chronological input and release samples for the detached surface.
 */
function replayMotion(
  engine: Engine,
  host: Surface,
  source: ReplaySource,
  options: Options,
) {
  const { gesture, fixed, interval } = settings(host, options)
  const frames = readFrames(source)
  const data = {
    ...host.data,
    ...host.data.view,
  }
  const cursor: Cursor = {}
  const samples: Sample[] = []

  for (const [index, frame] of frames.entries()) {
    const before = cursor.view ?? host.data.view
    const result = engine.advance(cursor, frame, data, gesture)
    const diagnostics =
      options.includeDecisions === true
        ? {
            cursor,
            before,
            fixed,
          }
        : undefined

    samples.push(inputSample(frame, result, diagnostics))

    const plan = releasePlan(result)

    if (!plan || options.includeAnimation !== true) {
      continue
    }

    for (const sample of sampleRelease(engine, plan, {
      start: frame.timeStamp,
      until: frames[index + 1]?.timeStamp ?? Infinity,
      interval,
    })) {
      cursor.view = sample.view
      samples.push(sample)
    }
  }

  return samples
}

/**
 * Expose full replay and retain the original input-only pan projection.
 * @param engine - Motion engine shared by live input and replay.
 * @returns Replay methods for native motion components.
 */
export function createReplay(engine: Engine) {
  return {
    /**
     * Replay without changing the mounted component or starting timers.
     * @param steps - Touch input, commands and waits in execution order.
     * @param options - Sampling interval and optional transform overrides.
     * @returns Snapshots on the virtual timeline.
     * @example
     * ```typescript
     * import type { TransformInstance } from '@one-touch/wechat'
     * declare const photo: TransformInstance
     * photo.replayScenario([{type:'command',name:'reset'}])
     * ```
     */
    replayScenario(
      this: Surface,
      steps: readonly ScenarioStep[],
      options?: Parameters<typeof runScenario>[3],
    ) {
      return runScenario(engine, this, steps, options)
    },
    /**
     * Process recorded contacts without changing the mounted surface.
     * @param source - Native touch frames or a version-one recording.
     * @param options - Gesture, diagnostic and animation sampling settings.
     * @returns Input samples with any requested release frames.
     * @example
     * ```typescript
     * import type { TransformInstance } from '@one-touch/wechat'
     * declare const photo: TransformInstance
     * const samples = photo.replay({ version: 1, frames: [] }) // []
     * ```
     */
    replay(this: Surface, source: ReplaySource, options: Options = {}) {
      return replayMotion(engine, this, source, options)
    },
    /**
     * Project recorded pan input onto the current surface.
     * @param frames - Native touches in timestamp order.
     * @returns Decisions, views and handoffs, or an empty array for other gestures.
     * @example
     * ```typescript
     * import type { DraggableInstance } from '@one-touch/wechat'
     * declare const photo: DraggableInstance
     * const point = { identifier: 1, clientX: 20, clientY: 30 }
     * const samples = photo.replayPan([
     *   { type: 'touchstart', timeStamp: 0, touches: [point], changedTouches: [point] },
     * ])
     * ```
     */
    replayPan(
      this: Surface,
      frames: readonly Parameters<Engine['advance']>[1][],
    ) {
      if (getGesture(this) !== MOTION.pan) {
        return []
      }

      return replayMotion(engine, this, frames, {
        includeDecisions: true,
      }).map(({ timeStamp, decision, view, handoff }) => ({
        timeStamp,
        decision,
        view,
        handoff,
      }))
    },
  }
}
