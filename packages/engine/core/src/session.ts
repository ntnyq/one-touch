import { getCenter } from '@one-touch/math'
import { INPUT_TYPE } from './constants.ts'
import type { GestureFrame, GestureInput, Point, TouchPoint } from './types.ts'

/**
 * Check both axes before projection or center calculation.
 * @param point - Raw or projected position.
 * @returns Whether both coordinates are finite.
 */
export function isFinitePoint(point: Point) {
  return Number.isFinite(point.x) && Number.isFinite(point.y)
}

/**
 * Retain arrival order across platform snapshots and discard lifted contacts.
 * @param previous - Previously active contacts.
 * @param current - Active contacts reported by the platform.
 * @returns Updated contacts in stable order.
 */
function trackPoints(
  previous: readonly TouchPoint[],
  current: readonly TouchPoint[],
): TouchPoint[] {
  const remaining = new Map<number, TouchPoint>()

  for (const point of current) {
    remaining.set(point.id, point)
  }

  if (remaining.size !== current.length) {
    throw new RangeError('Duplicate touch identifier')
  }

  const points: TouchPoint[] = []

  for (const { id } of previous) {
    const point = remaining.get(id)

    if (point) {
      points.push({
        ...point,
      })
      remaining.delete(id)
    }
  }

  for (const point of remaining.values()) {
    points.push({
      ...point,
    })
  }

  return points
}

/**
 * Ignore empty starts and moves when advancing a session.
 * @param input - Current input snapshot.
 * @param active - Previous active frame.
 * @returns The new frame or undefined for ignored input.
 */
export function resolveFrame<TRaw>(
  input: GestureInput<TRaw>,
  active?: GestureFrame<TRaw>,
) {
  const points =
    input.type === INPUT_TYPE.cancel
      ? []
      : trackPoints(active?.points ?? [], input.points)

  if (
    !points.length
    && (input.type === INPUT_TYPE.start || input.type === INPUT_TYPE.move)
  ) {
    return undefined
  }

  return createFrame(input, points, active)
}

/**
 * Compute the center and duration, clamping timestamps to the previous frame.
 * @param input - Current input snapshot.
 * @param points - Ordered active contacts.
 * @param active - Previous active frame.
 * @returns Initial, intermediate or final frame.
 */
function createFrame<TRaw>(
  input: GestureInput<TRaw>,
  points: TouchPoint[],
  active?: GestureFrame<TRaw>,
) {
  const changedPoints = input.changedPoints.map(point => ({
    ...point,
  }))
  // System interruptions can clear both lists. Reuse the last known center.
  const position =
    getCenter(points) ?? getCenter(changedPoints) ?? active?.center

  if (!position) {
    return undefined
  }

  const timeStamp = Math.max(
    active?.timeStamp ?? input.timeStamp,
    input.timeStamp,
  )
  const frame: GestureFrame<TRaw> = {
    ...input,
    timeStamp,
    points,
    changedPoints,
    center: position,
    duration: active ? active.duration + (timeStamp - active.timeStamp) : 0,
    isFirst: !active,
    isLast: !points.length,
  }

  return frame
}
