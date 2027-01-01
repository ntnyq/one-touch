import type { GestureFrame, Point } from '@one-touch/core'
import { AXIS, DIRECTION } from '@one-touch/plugin'
import { GESTURE_DEFAULTS } from '../constants.ts'
import type { MotionEvent } from '../types.ts'

/**
 * Choose horizontal on ties for deterministic diagonal drags.
 * @param vector - Displacement in input coordinates.
 * @returns Dominant axis.
 */
export function getDominantAxis(vector: Point) {
  return Math.abs(vector.x) >= Math.abs(vector.y) ? AXIS.x : AXIS.y
}

/**
 * Read the signed direction along an axis.
 * @param vector - Displacement in input coordinates.
 * @param axis - Optional locked axis.
 * @returns Direction or none for a stationary component.
 */
export function getDirection(vector: Point, axis = getDominantAxis(vector)) {
  if (!vector[axis]) {
    return DIRECTION.none
  }

  if (axis === AXIS.x) {
    return vector.x < 0 ? DIRECTION.left : DIRECTION.right
  }

  return vector.y < 0 ? DIRECTION.up : DIRECTION.down
}

/**
 * Weight recent samples by elapsed time and discard stale momentum on reversal.
 * @param current - Latest velocity component.
 * @param previous - Previous filtered component.
 * @param elapsed - Time since the last sample in milliseconds.
 * @param window - Smoothing duration in milliseconds.
 * @returns Filtered velocity on one axis.
 */
function smoothVelocity(
  current: number,
  previous: number,
  elapsed: number,
  window: number,
) {
  if (!previous || current * previous < 0 || elapsed >= window) {
    return current
  }

  return previous + (current - previous) * (elapsed / window)
}

/**
 * Measure motion without dividing by duplicate or regressing timestamps.
 * @param delta - Displacement since the last sample.
 * @param timeStamp - Current input time in milliseconds.
 * @param previous - Previous sample in the same tracking session.
 * @param window - Smoothing duration in milliseconds.
 * @returns Frame velocity and a smoothed estimate for release.
 */
export function computeDynamics(
  delta: Point,
  timeStamp: number,
  previous?: MotionEvent,
  window: number = GESTURE_DEFAULTS.pan.velocityWindow,
) {
  const elapsed = previous ? timeStamp - previous.timeStamp : 0
  const instantaneousVelocity =
    elapsed > 0
      ? {
          x: delta.x / elapsed,
          y: delta.y / elapsed,
        }
      : {
          x: 0,
          y: 0,
        }
  const { x, y } = instantaneousVelocity
  const previousVelocity = previous?.releaseVelocity
  const releaseVelocity =
    previousVelocity && elapsed > 0
      ? {
          x: smoothVelocity(x, previousVelocity.x, elapsed, window),
          y: smoothVelocity(y, previousVelocity.y, elapsed, window),
        }
      : (previousVelocity ?? instantaneousVelocity)

  return {
    instantaneousVelocity,
    releaseVelocity,
    speed: Math.hypot(x, y),
    direction: getDirection(delta),
  }
}

/**
 * Compute pan and swipe vectors. Zero elapsed time yields zero average velocity.
 * @param first - Initial center.
 * @param previous - Previous sample.
 * @param frame - Current frame.
 * @param window - Optional custom smoothing duration in milliseconds.
 * @returns Motion event with displacement and velocity estimates.
 */
export function computeMotion<TRaw>(
  first: Point,
  previous: MotionEvent<TRaw> | undefined,
  frame: GestureFrame<TRaw>,
  window?: number,
): MotionEvent<TRaw> {
  const { center, duration } = frame
  const last = previous?.center ?? first
  const delta = {
    x: center.x - last.x,
    y: center.y - last.y,
  }
  const x = center.x - first.x
  const y = center.y - first.y

  return {
    ...frame,
    ...computeDynamics(delta, frame.timeStamp, previous, window),
    delta,
    movement: {
      x,
      y,
    },
    velocity: duration
      ? {
          x: x / duration,
          y: y / duration,
        }
      : {
          x: 0,
          y: 0,
        },
  }
}
