import { INPUT_TYPE } from '../constants.ts'
import { isFinitePoint } from '../session.ts'
import type { GestureInput, InputType, TouchPoint } from '../types.ts'

/**
 * Viewport coordinates shared by browsers and mini programs.
 */
interface ClientTouch {
  /**
   * Platform contact identifier.
   */
  readonly identifier: number
  /**
   * Horizontal offset from the left viewport edge.
   */
  readonly clientX: number
  /**
   * Vertical offset from the top viewport edge.
   */
  readonly clientY: number
  /**
   * Optional pressure reported by the device.
   */
  readonly force?: number
}

/**
 * Minimal event shape accepting arrays and browser TouchList objects.
 */
export interface TouchEventLike {
  /**
   * Platform timestamp in milliseconds.
   */
  readonly timeStamp: number
  /**
   * Contacts still touching the screen.
   */
  readonly touches: ArrayLike<ClientTouch>
  /**
   * Contacts that triggered this event.
   */
  readonly changedTouches: ArrayLike<ClientTouch>
}

/**
 * Copy a contact, preserving zero pressure.
 * @param touch - Contact in viewport coordinates.
 * @returns A detached contact snapshot.
 */
function toPoint(touch: ClientTouch): TouchPoint {
  const point = {
    id: touch.identifier,
    x: touch.clientX,
    y: touch.clientY,
  }

  return touch.force === undefined
    ? point
    : {
        ...point,
        pressure: touch.force,
      }
}

/**
 * Normalize platform input in viewport coordinates.
 * @param type - Phase supplied by the event handler.
 * @param event - Touch event from one interaction region.
 * @param previous - Previously tracked contacts. Pass an empty array when idle to scope global touch lists to this area.
 * @returns Snapshot retaining the original event. Invalid terminal samples cancel the session.
 * @example
 * ```typescript
 * import { INPUT_TYPE, normalizeTouch } from 'one-touch'
 * const point = { identifier: 1, clientX: 5, clientY: 10 }
 * const input = normalizeTouch(INPUT_TYPE.start, { timeStamp: 0, touches: [point], changedTouches: [point] })
 * console.log(input.points[0]?.x) // 5
 * ```
 */
export function normalizeTouch<TRaw extends TouchEventLike>(
  type: InputType,
  event: TRaw,
  previous?: readonly TouchPoint[],
): GestureInput<TRaw> {
  const changedPoints = readList(event.changedTouches)
  let points = readList(event.touches)

  if (!changedPoints || !points) {
    return cancellation(event)
  }

  if (previous) {
    // Only a start can admit new identifiers from a page-wide touch list.
    const ids = new Set(previous.map(point => point.id))

    if (type === INPUT_TYPE.start) {
      for (const point of changedPoints) {
        ids.add(point.id)
      }
    }

    points = points.filter(point => ids.has(point.id))
  }

  const input = {
    type,
    timeStamp: event.timeStamp,
    points,
    changedPoints,
    rawEvent: event,
  }

  if (
    (type === INPUT_TYPE.end || type === INPUT_TYPE.cancel)
    && !validRelease(input)
  ) {
    return cancellation(event)
  }

  return input
}

/**
 * Check only scoped contacts so unrelated page touches cannot cancel a gesture.
 * @param input - Host sample after filtering.
 * @returns Whether the terminal frame can safely be forwarded.
 */
function validRelease({ timeStamp, points, changedPoints }: GestureInput) {
  return (
    Number.isFinite(timeStamp)
    && points.every(isFinitePoint)
    && changedPoints.every(isFinitePoint)
    && (points.length < 2
      || new Set(points.map(point => point.id)).size === points.length)
  )
}

/**
 * Read host lists defensively, including sparse array-like values.
 * @param list - Native touches or changed touches.
 * @returns A snapshot, or undefined for a missing list or contact.
 */
function readList(list: ArrayLike<ClientTouch | null> | undefined) {
  if (!list || !Number.isSafeInteger(list.length) || list.length < 0) {
    return undefined
  }

  const points: TouchPoint[] = []

  for (let i = 0; i < list.length; i++) {
    const touch = list[i]

    if (!touch) {
      return undefined
    }

    points.push(toPoint(touch))
  }

  return points
}

/**
 * Reuse the last accepted center and time through the core cancel fallback.
 * @param rawEvent - Unusable host sample.
 * @returns Empty cancellation with the original event attached.
 */
function cancellation<TRaw>(rawEvent: TRaw): GestureInput<TRaw> {
  return {
    type: INPUT_TYPE.cancel,
    timeStamp: 0,
    points: [],
    changedPoints: [],
    rawEvent,
  }
}
