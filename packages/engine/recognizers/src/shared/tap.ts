import type { GestureFrame } from '@one-touch/core'
import { getDistance } from '@one-touch/math'

/**
 * Minimal matching history without native events or contact arrays.
 */
export type TapCandidate = Pick<GestureFrame, 'timeStamp' | 'center'>

/**
 * Match a release to another release or a second press.
 * @param previous - Previous qualifying release.
 * @param frame - Candidate frame.
 * @param interval - Maximum gap in milliseconds.
 * @param radius - Maximum distance in input units.
 * @returns Whether both matching limits hold.
 */
export function isMatchingTap(
  previous: TapCandidate | undefined,
  frame: TapCandidate,
  interval: number,
  radius: number,
) {
  if (!previous) {
    return false
  }

  const gap = frame.timeStamp - previous.timeStamp

  return (
    gap >= 0
    && gap <= interval
    && getDistance(previous.center, frame.center) <= radius
  )
}

/**
 * Reject overlong taps immediately and check the minimum only on release.
 * @param frame - Current contact duration and release status.
 * @param minDuration - Earliest accepted release in milliseconds.
 * @param maxDuration - Latest accepted release in milliseconds.
 * @returns Whether the tap can no longer meet the duration limits.
 */
export function isOutsideTapDuration(
  frame: GestureFrame,
  minDuration: number,
  maxDuration: number,
) {
  return (
    frame.duration > maxDuration
    || (frame.isLast && frame.duration < minDuration)
  )
}
