import { INPUT_TYPE } from '@one-touch/core'
import type { GestureFrame } from '@one-touch/core'
import { TRACE } from '@one-touch/manager'
import type { GestureTrace } from '@one-touch/manager'
import { DIRECTION } from '@one-touch/plugin'

/**
 * Recognition decisions exclude scalar measurements and operation timings.
 */
type Decision = Extract<
  GestureTrace,
  { kind: typeof TRACE.event | typeof TRACE.failure }
>

/**
 * Resolve the dominant axis, choosing horizontal on ties.
 * @param x - Horizontal displacement.
 * @param y - Vertical displacement.
 * @returns Direction of center movement.
 */
function getDominantDirection(x: number, y: number) {
  let direction: (typeof DIRECTION)[keyof typeof DIRECTION] = DIRECTION.none

  if (Math.abs(x) >= Math.abs(y) && x) {
    direction = x < 0 ? DIRECTION.left : DIRECTION.right
  } else if (y) {
    direction = y < 0 ? DIRECTION.up : DIRECTION.down
  }

  return direction
}

/**
 * Measure center displacement only across matching contact groups.
 * @param frame - Current normalized input.
 * @param previous - Last sample without the native event.
 * @returns Instantaneous speed and dominant direction in input coordinates.
 */
function measureFrameMotion(
  frame: GestureFrame,
  previous?: Pick<GestureFrame, 'points' | 'center' | 'timeStamp'>,
) {
  const points = frame.isLast ? frame.changedPoints : frame.points

  if (
    !previous
    || frame.isFirst
    || frame.type === INPUT_TYPE.cancel
    || previous.points.length !== points.length
    || !previous.points.every((point, i) => point.id === points[i]?.id)
  ) {
    return {
      speed: 0,
      direction: DIRECTION.none,
    }
  }

  const elapsed = frame.timeStamp - previous.timeStamp
  const x = frame.center.x - previous.center.x
  const y = frame.center.y - previous.center.y
  const direction = getDominantDirection(x, y)

  return {
    speed: elapsed > 0 ? Math.hypot(x, y) / elapsed : 0,
    direction,
  }
}

/**
 * Select session-owned data so native events can be released immediately.
 * @param frame - Current normalized frame.
 * @param previous - Previous motion sample.
 * @returns Motion and timing at the current frame.
 */
function captureFrameSample(
  frame: GestureFrame,
  previous?: Pick<GestureFrame, 'points' | 'center' | 'timeStamp'>,
) {
  const { type, points, center, timeStamp, duration } = frame

  return {
    type,
    points,
    center,
    timeStamp,
    duration,
    ...measureFrameMotion(frame, previous),
  }
}

/**
 * Keep one frame-indexed entry per plugin without retaining the full trace.
 * @returns Independent snapshots for either measurements or recognizer decisions.
 */
function createPluginHistory<T extends { plugin: string }>() {
  const entries = new Map<string, T & { frameIndex: number }>()

  return {
    record(entry: T, frameIndex: number) {
      entries.set(entry.plugin, {
        ...entry,
        frameIndex,
      })
    },
    clear: () => entries.clear(),
    values: () => entries.values(),
  }
}

/**
 * Keep one session of live motion and the latest decision per recognizer.
 * Wire both callbacks to the same manager. Timer dispatches also trigger updates.
 * @param notify - Invalidate a view after each change.
 * @returns Manager callbacks and a detached snapshot reader.
 * @example
 * ```typescript
 * import { createGesture } from 'one-touch'
 * import { createLiveDebugger } from 'one-touch/devtools'
 * const live = createLiveDebugger()
 * const gesture = createGesture({ trace: live.trace, onInput: live.onInput })
 * console.log(live.getState().decisions)
 * gesture.destroy()
 * ```
 */
export function createLiveDebugger(notify?: () => void) {
  const decisions = createPluginHistory<Decision>()
  const debug =
    createPluginHistory<Extract<GestureTrace, { kind: typeof TRACE.debug }>>()
  let processing = false
  let frameIndex = -1
  let sample: ReturnType<typeof captureFrameSample> | undefined

  function reset() {
    processing = false
    decisions.clear()
    debug.clear()
    frameIndex = -1
    sample = undefined
  }

  return {
    /**
     * Process manager events, withdrawals and lifecycle changes.
     * @param entry - Notification in dispatch order.
     * @example
     * ```typescript
     * import { TRACE } from '@one-touch/manager'
     * import { createLiveDebugger } from 'one-touch/devtools'
     * const live = createLiveDebugger()
     * live.trace({ kind: TRACE.input, type: 'start', contacts: 1, isFirst: true, timeStamp: 0 })
     * live.getState().frameIndex // 0
     * ```
     */
    trace(entry: GestureTrace) {
      if (entry.kind === TRACE.lifecycle) {
        return
      }

      if (entry.kind === TRACE.input) {
        if (entry.isFirst) {
          reset()
        }

        processing = true
        frameIndex++

        // Recognition runs before onInput. Publish the complete frame there.
        return
      }

      if (entry.kind === TRACE.debug) {
        debug.record(entry, frameIndex)
      } else if ('plugin' in entry) {
        decisions.record(entry, frameIndex)
      } else {
        reset()
      }

      if (!processing) {
        notify?.()
      }
    },
    /**
     * Update motion after recognition without retaining raw platform events.
     * @param frame - Accepted input in application coordinates.
     * @example
     * ```typescript
     * import { createGesture } from 'one-touch'
     * import { createLiveDebugger } from 'one-touch/devtools'
     * const live = createLiveDebugger()
     * const gesture = createGesture({ trace: live.trace, onInput: frame => live.onInput(frame) })
     * // Each accepted frame updates the motion sample.
     * ```
     */
    onInput(frame: GestureFrame) {
      processing = false
      sample = captureFrameSample(frame, sample)
      notify?.()
    },
    /**
     * Read the latest frame and decisions, indexed from zero per session.
     * @returns Current motion in input units per millisecond and recognizer results.
     * @example
     * ```typescript
     * import { createLiveDebugger } from 'one-touch/devtools'
     * const live = createLiveDebugger()
     * live.getState().frameIndex // -1 before the first frame
     * ```
     */
    getState() {
      return {
        frameIndex,
        sample: sample && {
          ...sample,
        },
        /**
         * Latest diagnostic per plugin in this session, separate from arbitration.
         */
        debug: Array.from(debug.values(), entry => ({
          ...entry,
        })),
        decisions: Array.from(decisions.values(), entry => ({
          ...entry,
        })),
      }
    },
  }
}
