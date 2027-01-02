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
 * Isolate frame data from platforms that reuse pen samples.
 * @param point - Contact reported by the input source.
 * @returns A snapshot that preserves the absence of pen data.
 */
function snapshotPoint(point: TouchPoint): TouchPoint {
  const copy = {
    ...point,
  }

  if (point.pen) {
    copy.pen = Object.freeze({
      ...point.pen,
    })
  }

  return Object.freeze(copy)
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
  // A single contact has no ordering or duplicate IDs to resolve.
  if (current.length === 1 && current[0]) {
    return [snapshotPoint(current[0])]
  }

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
      points.push(snapshotPoint(point))
      remaining.delete(id)
    }
  }

  for (const point of remaining.values()) {
    points.push(snapshotPoint(point))
  }

  return points
}

/**
 * A cancellation may retire contacts but cannot introduce new ones.
 * Empty changes represent an unscoped interruption.
 * @param input - Complete active snapshot and interrupted contacts.
 * @param previous - Contacts accepted before cancellation.
 * @returns Surviving contacts, or undefined for an unrelated interruption.
 */
function getSurvivors(input: GestureInput, previous: readonly TouchPoint[]) {
  if (!input.changedPoints.length) {
    return []
  }

  const cancelled = new Set(input.changedPoints.map(point => point.id))

  if (!previous.some(point => cancelled.has(point.id))) {
    return undefined
  }

  const active = input.points.filter(
    point =>
      !cancelled.has(point.id) && previous.some(old => old.id === point.id),
  )

  return trackPoints(previous, active)
}

/**
 * Ignore empty starts and moves when advancing a session.
 * @param input - Current input snapshot.
 * @param active - Previous active frame.
 * @param retainContacts - Scope cancellation to changed contacts.
 * @returns The new frame or undefined for ignored input.
 */
export function resolveFrame<TRaw>(
  input: GestureInput<TRaw>,
  active?: GestureFrame<TRaw>,
  retainContacts = false,
) {
  if (input.type === INPUT_TYPE.cancel) {
    const points =
      retainContacts && active ? getSurvivors(input, active.points) : []

    return points && createFrame(input, points, active)
  }

  const points = trackPoints(active?.points ?? [], input.points)

  if (!points.length && input.type !== INPUT_TYPE.end) {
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
  const changedPoints =
    input.changedPoints.length === 1 && input.changedPoints[0]
      ? [snapshotPoint(input.changedPoints[0])]
      : input.changedPoints.map(snapshotPoint)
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
    points: Object.freeze(points),
    changedPoints: Object.freeze(changedPoints),
    center: Object.freeze(position),
    duration: active ? active.duration + (timeStamp - active.timeStamp) : 0,
    isFirst: !active,
    isLast: !points.length,
  }

  // Only session-owned data is frozen. The host retains ownership of rawEvent.
  return Object.freeze(frame)
}
