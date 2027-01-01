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
  let last: MotionEvent<TRaw> | undefined
  let current: GestureFrame<TRaw> | undefined
  let event: MotionEvent<TRaw> | undefined
  let offset = 0
  let isInterrupted = false
  const flags: ContactFlags = {
    tapTolerance: GESTURE_DEFAULTS.tap.tolerance,
    isPanning: false,
    hasLongPressed: false,
  }

  function reset() {
    first = undefined
    last = undefined
    current = undefined
    event = undefined
    flags.isPanning = false
    flags.hasLongPressed = false
  }

  function read(frame: GestureFrame<TRaw>) {
    if (current !== frame) {
      if (frame.isFirst) {
        reset()

        if (frame.points.length === POINTER_COUNT.single) {
          first = frame
        }
      }

      current = frame
      event = undefined

      if (first) {
        isInterrupted = hasInterruption(first, frame)
        event = computeMotion(first.center, last, frame)
        offset = getDistance(first.center, frame.center)
        last = event

        if (isInterrupted || frame.isLast) {
          first = undefined
          last = undefined
        }
      }
    }

    return (
      event && {
        event,
        offset,
        isInterrupted,
        flags,
      }
    )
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
