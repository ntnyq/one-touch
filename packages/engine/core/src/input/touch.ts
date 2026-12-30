import { INPUT_TYPE } from '../constants.ts'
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
 * @returns Snapshot retaining the original event reference.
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
  const changedPoints = Array.from(event.changedTouches, toPoint)
  let points = Array.from(event.touches, toPoint)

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

  return {
    type,
    timeStamp: event.timeStamp,
    points,
    changedPoints,
    rawEvent: event,
  }
}
