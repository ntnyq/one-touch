import { containsPoint, getIntersectionArea } from '@one-touch/math'
import type { Point, Rect } from '@one-touch/math'
import { DEFAULTS, OVERLAP } from './constants.ts'
import type { DropEvent, DropzoneOptions } from './types.ts'

/**
 * Test a measured destination against one drag sample.
 * @param event - Payload and current geometry.
 * @param overlap - Selected hit test.
 * @returns Whether this destination participates in arbitration.
 */
function matches<T>(
  event: DropEvent<T>,
  overlap: DropzoneOptions<T>['overlap'],
) {
  const { target, rect, pointer } = event

  if (typeof overlap === 'function') {
    return overlap(event)
  }

  if (target.width <= 0 || target.height <= 0) {
    return false
  }

  if (overlap === OVERLAP.pointer) {
    return containsPoint(target, pointer)
  }

  if (overlap === OVERLAP.center) {
    return containsPoint(target, {
      x: rect.x + rect.width / 2,
      y: rect.y + rect.height / 2,
    })
  }

  const area = getIntersectionArea(rect, target)

  return (
    area > 0
    && (typeof overlap !== 'number'
      || area >= overlap * rect.width * rect.height)
  )
}

/**
 * A destination paired with the geometry used for its latest successful test.
 */
type Match<T> = { zone: DropzoneOptions<T>; event: DropEvent<T> }

/**
 * Pick one eligible target. Later registrations win equal priorities.
 * @param zones - Registered destinations.
 * @param current - Current pointer and dragged rectangle.
 * @returns The highest priority match, if any.
 */
function findTarget<T>(
  zones: Set<DropzoneOptions<T>>,
  current: Omit<DropEvent<T>, 'target'>,
) {
  let next: Match<T> | undefined
  let best = -Infinity

  for (const zone of zones) {
    const priority = zone.priority ?? DEFAULTS.priority

    if (priority < best || zone.accept?.(current.item) === false) {
      continue
    }

    const event = {
      ...current,
      target: zone.getRect(),
    }

    if (matches(event, zone.overlap)) {
      next = {
        zone,
        event,
      }
      best = priority
    }
  }

  return next
}

/**
 * Track enter and leave transitions separately from the drag lifecycle.
 * @param zones - Registered destinations.
 * @param read - Latest drag sample, cleared on cancellation.
 * @returns Target transition operations.
 */
function createHover<T>(
  zones: Set<DropzoneOptions<T>>,
  read: () => Omit<DropEvent<T>, 'target'> | undefined,
) {
  let active: Match<T> | undefined

  /**
   * Clear the old target before invoking user code.
   */
  function leave() {
    const previous = active

    active = undefined
    previous?.zone.onLeave?.(previous.event)
  }

  /**
   * Remeasure even when only the host scroll position changed.
   */
  function refresh(move = true) {
    const current = read()

    if (!current) {
      return
    }

    const next = findTarget(zones, current)

    if (current !== read()) {
      return
    }

    const changed = active?.zone !== next?.zone

    if (changed) {
      leave()
    }

    if (!next || current !== read() || !zones.has(next.zone)) {
      return
    }

    enter(next, changed, move)
  }

  /**
   * Skip the movement callback when entering removes the target.
   */
  function enter(next: Match<T>, changed: boolean, move: boolean) {
    active = next

    if (changed) {
      next.zone.onEnter?.(next.event)
    }

    if (move && active === next) {
      next.zone.onMove?.(next.event)
    }
  }

  return {
    leave,
    refresh,
    /**
     * Consume hover without emitting a leave after a drop.
     */
    take() {
      const result = active

      active = undefined

      return result
    },
    /**
     * Unregister and clear hover if this was the active target.
     */
    remove(zone: DropzoneOptions<T>) {
      zones.delete(zone)

      if (active?.zone === zone) {
        leave()
      }
    },
  }
}

/**
 * Validate eligibility settings once per registration.
 * @param options - Destination geometry, policy and callbacks.
 * @returns An independent registration with defaults.
 */
function resolveZone<T>(options: DropzoneOptions<T>) {
  const { priority = DEFAULTS.priority, overlap = OVERLAP.pointer } = options

  if (
    !Number.isFinite(priority)
    || (typeof overlap === 'number' && !(overlap > 0 && overlap <= 1))
  ) {
    throw new RangeError('Invalid drop priority or overlap')
  }

  return {
    ...options,
    priority,
    overlap,
  }
}

/**
 * Track a single drag across dynamically registered destinations.
 * @template T - Payload shared by compatible destinations.
 * @param initial - Optional first destination.
 * @returns Register targets, update hover, drop once, cancel or destroy.
 * @example
 * ```typescript
 * import { createDropzone } from 'one-touch/interactions'
 * const rect = {x:0,y:0,width:100,height:50}
 * const zones = createDropzone<string>({getRect:()=>rect,onDrop:console.log})
 * zones.update('card', {x:20,y:20}, rect)
 * zones.drop()
 * zones.destroy()
 * ```
 */
export function createDropzone<T = unknown>(initial?: DropzoneOptions<T>) {
  const zones = new Set<DropzoneOptions<T>>()
  const hover = createHover(zones, () => sample)
  let sample: { item: T; pointer: Point; rect: Rect } | undefined
  let destroyed = false

  function register(options: DropzoneOptions<T>) {
    if (destroyed) {
      throw new Error('Dropzone destroyed')
    }

    const zone = resolveZone(options)

    zones.add(zone)

    return () => hover.remove(zone)
  }

  function update(item: T, pointer: Point, rect: Rect) {
    if (destroyed) {
      return
    }

    sample = {
      item,
      pointer,
      rect,
    }
    hover.refresh()
  }

  function drop() {
    if (!sample) {
      return false
    }

    hover.refresh(false)
    const target = hover.take()

    sample = undefined
    target?.zone.onDrop?.(target.event)

    return !!target
  }

  function cancel() {
    sample = undefined
    hover.leave()
  }

  function destroy() {
    destroyed = true
    zones.clear()
    cancel()
  }

  if (initial) {
    register(initial)
  }

  return {
    /**
     * Register a distinct target and return its idempotent removal callback.
     * @param options - Live geometry, hit test and callbacks for this destination.
     * @returns A function that unregisters only this destination.
     * @example
     * ```typescript
     * import { createDropzone } from 'one-touch/interactions'
     * const rect = { x: 0, y: 0, width: 80, height: 40 }
     * const zones = createDropzone()
     * const remove = zones.register({ getRect: () => rect })
     * remove()
     * ```
     */
    register,
    /**
     * Start or advance a drag with current geometry.
     * @param item - Payload passed to destination callbacks.
     * @param pointer - Current pointer position in the destination coordinate system.
     * @param rect - Dragged bounds in the same coordinate system.
     * @example
     * ```typescript
     * import { createDropzone } from 'one-touch/interactions'
     * const rect = { x: 0, y: 0, width: 80, height: 40 }
     * const zones = createDropzone<string>({ getRect: () => rect, onEnter: e => console.log(e.item) })
     * zones.update('card', { x: 10, y: 10 }, rect) // logs 'card'
     * ```
     */
    update,
    /**
     * Repeat the hit test with the last drag sample after destinations move.
     * @example
     * ```typescript
     * import { createDropzone } from 'one-touch/interactions'
     * const rect = { x: 0, y: 0, width: 80, height: 40 }
     * const zones = createDropzone<string>({ getRect: () => rect, onEnter: e => console.log(e.item) })
     * zones.update('card', { x: 10, y: 10 }, rect) // logs 'card'
     * rect.x = 100
     * zones.refresh()
     * zones.drop() // false
     * ```
     */
    refresh: () => hover.refresh(),
    /**
     * Recheck the final geometry and consume the drag before committing.
     * @returns Whether a destination matched the final sample.
     * @example
     * ```typescript
     * import { createDropzone } from 'one-touch/interactions'
     * const rect = { x: 0, y: 0, width: 80, height: 40 }
     * const zones = createDropzone<string>({ getRect: () => rect, onEnter: e => console.log(e.item) })
     * zones.update('card', { x: 10, y: 10 }, rect) // logs 'card'
     * zones.drop() // true
     * zones.drop() // false
     * ```
     */
    drop,
    /**
     * Discard a pending drag without committing.
     * @example
     * ```typescript
     * import { createDropzone } from 'one-touch/interactions'
     * const rect = { x: 0, y: 0, width: 80, height: 40 }
     * const zones = createDropzone<string>({ getRect: () => rect, onEnter: e => console.log(e.item) })
     * zones.update('card', { x: 10, y: 10 }, rect) // logs 'card'
     * zones.cancel()
     * zones.drop() // false
     * ```
     */
    cancel,
    /**
     * Release targets and prevent further input.
     * @example
     * ```typescript
     * import { createDropzone } from 'one-touch/interactions'
     * const zones = createDropzone()
     * zones.destroy() // Further registrations throw.
     * ```
     */
    destroy,
  }
}
