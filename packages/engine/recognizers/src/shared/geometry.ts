import { INPUT_TYPE } from '@one-touch/core'
import type { GestureFrame } from '@one-touch/core'
import {
  getCenter,
  getAngle,
  composeTransform,
  getDistance,
  TURN_DEGREES,
} from '@one-touch/math'
import type { TransformEvent } from '../types.ts'
import { computeDynamics } from './motion.ts'

/**
 * Ignore unstable ratios and directions below one millionth of an input unit.
 */
const MIN_DISTANCE = 1e-6

/**
 * Measure only consecutive valid pairs. Recovery from overlap establishes a fresh baseline.
 * @param previous - Previous snapshot in arrival order.
 * @param points - Contacts in previous arrival order.
 * @returns Relative scale and shortest signed rotation in degrees.
 */
function measureChange(previous: GestureFrame, points: GestureFrame['points']) {
  const [a, b] = previous.points
  const [c, d] = points
  const neutral = {
    deltaScale: 1,
    deltaRotation: 0,
  }

  if (!a || !b || !c || !d) {
    return neutral
  }

  const before = getDistance(a, b)
  const after = getDistance(c, d)

  if (Math.min(before, after) < MIN_DISTANCE) {
    return neutral
  }

  const angleDelta = getAngle(c, d) - getAngle(a, b)
  // Unwrap the branch cut while retaining the sign of exact half turns.
  const deltaRotation =
    Math.abs(angleDelta) > TURN_DEGREES.half
      ? angleDelta - Math.sign(angleDelta) * TURN_DEGREES.full
      : angleDelta

  return {
    deltaScale: after / before,
    deltaRotation,
  }
}

/**
 * Determine whether a displacement can be measured without changing pivots.
 * @param previous - Last tracked frame.
 * @param frame - Incoming frame.
 * @returns Whether all ordered identifiers match.
 */
export function hasSameContacts(
  previous: GestureFrame,
  frame: Pick<GestureFrame, 'points'>,
) {
  if (previous.points.length !== frame.points.length) {
    return false
  }

  for (let i = 0; i < previous.points.length; i++) {
    if (previous.points[i]?.id !== frame.points[i]?.id) {
      return false
    }
  }

  return true
}

/**
 * Measure the previous contact set before rebasing on the surviving fingers.
 * @param previous - Last frame in arrival order.
 * @param frame - Current active and lifted contacts.
 * @returns Geometry for this step only. The event keeps the active frame.
 */
function getFinalContacts(previous: GestureFrame, frame: GestureFrame) {
  if (frame.type !== INPUT_TYPE.end || !frame.changedPoints.length) {
    return frame
  }

  const ending = [...frame.points, ...frame.changedPoints]

  if (ending.length !== previous.points.length) {
    return frame
  }

  const points = previous.points.flatMap(({ id }) =>
    ending.filter(p => p.id === id),
  )

  return {
    points,
    center: getCenter(points) ?? frame.center,
  }
}

/**
 * Neutral displacement at activation or a change of contacts.
 */
const ZERO_POINT = Object.freeze({
  x: 0,
  y: 0,
})

/**
 * Build a transform snapshot. Contact changes retain accumulated values without moving the content.
 * @param frame - Current session frame.
 * @param previous - Last accumulated transform, absent at activation.
 * @param elapsed - Milliseconds since activation.
 * @param measure - Relative scale and angle estimator for matching contacts.
 * @returns Center motion and the composed mapping in input coordinates.
 */
export function measureTransform<TRaw>(
  frame: GestureFrame<TRaw>,
  previous?: TransformEvent<TRaw>,
  elapsed = 0,
  measure = measureChange,
): TransformEvent<TRaw> {
  if (!previous) {
    return {
      ...frame,
      ...computeDynamics(ZERO_POINT, frame.timeStamp),
      delta: ZERO_POINT,
      movement: ZERO_POINT,
      translation: ZERO_POINT,
      velocity: ZERO_POINT,
      scale: 1,
      deltaScale: 1,
      rotation: 0,
      deltaRotation: 0,
      matrix: [1, 0, 0, 1, 0, 0],
    }
  }

  const sample = getFinalContacts(previous, frame)
  const { points, center } = sample
  const contactsMatch = hasSameContacts(previous, sample)
  const delta = contactsMatch
    ? {
        x: center.x - previous.center.x,
        y: center.y - previous.center.y,
      }
    : ZERO_POINT
  const movement = {
    x: previous.movement.x + delta.x,
    y: previous.movement.y + delta.y,
  }
  const change = contactsMatch
    ? measure(previous, points)
    : {
        deltaScale: 1,
        deltaRotation: 0,
      }

  return {
    ...frame,
    ...change,
    ...computeDynamics(delta, frame.timeStamp, previous),
    delta,
    movement,
    translation: movement,
    velocity: elapsed
      ? {
          x: movement.x / elapsed,
          y: movement.y / elapsed,
        }
      : ZERO_POINT,
    scale: previous.scale * change.deltaScale,
    rotation: previous.rotation + change.deltaRotation,
    matrix: contactsMatch
      ? composeTransform(previous.matrix, previous.center, center, change)
      : previous.matrix,
  }
}
