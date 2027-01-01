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
function toTouchPoint(touch: ClientTouch): TouchPoint {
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
 * @returns Snapshot retaining the original event. Invalid starts and moves are empty. Invalid terminal samples cancel the session.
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
  if (!isHostEvent(event)) {
    return createInvalidInput(type, event)
  }

  const changedPoints = readTouchList(event.changedTouches)
  let points = readTouchList(event.touches)

  if (!changedPoints || !points) {
    return createInvalidInput(type, event)
  }

  if (previous) {
    points = scopeTouches(type, previous, points, changedPoints)
  }

  const input = {
    type,
    timeStamp: event.timeStamp,
    points,
    changedPoints,
    rawEvent: event,
  }

  // Check coordinates after scoping so unrelated page contacts cannot interrupt input.
  if (
    !Number.isFinite(input.timeStamp)
    || !hasValidContacts(points)
    || !hasValidContacts(changedPoints)
  ) {
    return createInvalidInput(type, event)
  }

  return input
}

/**
 * Check the host fields used by recognizers before copying them to a frame.
 * @param points - Active or changed contacts in the same snapshot.
 * @returns Whether coordinates and supplied pressures are finite and identifiers are unique.
 */
function hasValidContacts(points: readonly TouchPoint[]) {
  for (const point of points) {
    if (
      !isFinitePoint(point)
      || (point.pressure !== undefined && !Number.isFinite(point.pressure))
    ) {
      return false
    }
  }

  return (
    points.length < 2
    || new Set(points.map(point => point.id)).size === points.length
  )
}

/**
 * Read host lists defensively, including sparse array-like values.
 * @param list - Native touches or changed touches.
 * @returns A snapshot, or undefined for a malformed list or identifier.
 */
function readTouchList(list: ArrayLike<ClientTouch | null> | undefined) {
  if (!list || !Number.isSafeInteger(list.length) || list.length < 0) {
    return undefined
  }

  const points: TouchPoint[] = []

  for (let i = 0; i < list.length; i++) {
    const touch = list[i]

    if (!touch) {
      return undefined
    }

    const point = toTouchPoint(touch)

    // An invalid ID cannot distinguish an unrelated contact from a tracked one.
    if (!Number.isFinite(point.id)) {
      return undefined
    }

    points.push(point)
  }

  return points
}

/**
 * Empty starts and moves are ignored by the session. A rejected release
 * cancels the session because the host has retired the contact.
 * @param type - Host phase before normalization.
 * @param rawEvent - Unusable host sample.
 * @returns Empty input with the original event attached.
 */
function createInvalidInput<TRaw>(
  type: InputType,
  rawEvent: TRaw,
): GestureInput<TRaw> {
  return {
    type: type === INPUT_TYPE.end ? INPUT_TYPE.cancel : type,
    timeStamp: 0,
    points: [],
    changedPoints: [],
    rawEvent,
  }
}

/**
 * Native bridges can deliver null even when a component declares a touch event.
 * @param event - Unchecked host value.
 * @returns Whether contact lists can be read.
 */
function isHostEvent(event: unknown) {
  return typeof event === 'object' && event !== null
}

/**
 * Only starts can admit new identifiers from a page-wide touch list.
 * @param type - Incoming touch phase.
 * @param previous - Contacts tracked by this interaction region.
 * @param points - Current page contacts.
 * @param changedPoints - Contacts that triggered the event.
 * @returns Active local contacts in host order.
 */
function scopeTouches(
  type: InputType,
  previous: readonly TouchPoint[],
  points: TouchPoint[],
  changedPoints: readonly TouchPoint[],
) {
  if (
    type !== INPUT_TYPE.start
    && previous.length === 1
    && points.length === 1
  ) {
    return points[0]?.id === previous[0]?.id ? points : []
  }

  const ids = new Set(previous.map(point => point.id))

  if (type === INPUT_TYPE.start) {
    for (const point of changedPoints) {
      ids.add(point.id)
    }
  }

  return points.filter(point => ids.has(point.id))
}
