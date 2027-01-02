import { INPUT_TYPE } from '@one-touch/core'
import type { GestureFrame } from '@one-touch/core'
import { getDistance } from '@one-touch/math'
import { POINTER_COUNT } from '@one-touch/plugin'
import { GESTURE_DEFAULTS } from '../constants.ts'
import type { MotionEvent } from '../types.ts'
import { computeMotion } from './motion.ts'

/**
 * Share motion and exclusion flags between single-contact plugins.
 * @returns One cached measurement per frame, scoped to a manager.
 */
export function createContact<TRaw>() {
  let first: GestureFrame<TRaw> | undefined
  let current: GestureFrame<TRaw> | undefined
  let sample: ContactSample<TRaw> | undefined
  const flags: ContactFlags = {
    tapTolerance: GESTURE_DEFAULTS.tap.tolerance,
    isPanning: false,
    hasLongPressed: false,
  }

  /**
   * Release the cached frame and clear session flags.
   */
  function reset() {
    first = undefined
    current = undefined
    sample = undefined
    flags.isPanning = false
    flags.hasLongPressed = false
  }

  /**
   * Share one sample across recognizers, including on the final frame.
   * @param frame - Accepted input snapshot.
   * @returns The current measurement while tracking a single contact.
   */
  function read(frame: GestureFrame<TRaw>) {
    if (current === frame) {
      return sample
    }

    if (frame.isFirst) {
      reset()

      if (frame.points.length === POINTER_COUNT.single) {
        first = frame
      }
    }

    current = frame

    if (!first) {
      sample = undefined

      return undefined
    }

    sample = {
      event: computeMotion(first.center, sample?.event, frame),
      offset: getDistance(first.center, frame.center),
      isInterrupted: hasInterruption(first, frame),
      flags,
    }

    if (sample.isInterrupted || frame.isLast) {
      first = undefined
    }

    return sample
  }

  return {
    reset,
    read,
    // Press recognizers require a physical start. Drag recognizers still need this origin.
    readPress(frame: GestureFrame<TRaw>) {
      return frame.isHandoff === true ? undefined : read(frame)
    },
    flags,
  }
}

/**
 * Reject contact replacement and extra fingers until the next session.
 * @param first - Initial contact snapshot.
 * @param frame - Updated snapshot, possibly without a lifted contact.
 * @returns Whether single-contact tracking must stop.
 */
function hasInterruption(first: GestureFrame, frame: GestureFrame) {
  const point = frame.points[0] ?? frame.changedPoints[0]

  return (
    frame.type === INPUT_TYPE.cancel
    || frame.points.length > POINTER_COUNT.single
    || (point !== undefined && point.id !== first.points[0]?.id)
  )
}

/**
 * State shared only by recognizers in the same competition scope.
 */
export interface ContactFlags {
  /**
   * Resolved movement tolerance of the installed tap recognizer.
   */
  tapTolerance: number
  /**
   * Active drag suppresses the current tap.
   */
  isPanning: boolean
  /**
   * A delivered long press suppresses the current tap.
   */
  hasLongPressed: boolean
}

/**
 * Per-frame motion and shared recognition state.
 */
export interface ContactSample<TRaw> {
  /**
   * Motion relative to the initial contact.
   */
  event: MotionEvent<TRaw>
  /**
   * Distance from the initial center.
   */
  offset: number
  /**
   * Whether another contact or cancellation ended tracking.
   */
  isInterrupted: boolean
  /**
   * Session state shared by press and movement recognizers.
   */
  flags: ContactFlags
}
