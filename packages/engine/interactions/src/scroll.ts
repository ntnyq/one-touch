import type { Point, Rect } from '@one-touch/math'
import { DEFAULTS } from './constants.ts'
import { assertInput } from './geometry.ts'
import type { EdgeScrollOptions } from './types.ts'

/**
 * Convert host frame intervals to the seconds used by edge velocity.
 */
const MS_PER_SECOND = 1000

/**
 * Resolve an edge velocity curve once per controller.
 * @param options - Distance threshold, maximum speed and exponent.
 * @returns Signed speed from a local coordinate and visible extent.
 * @example
 * ```typescript
 * import { createEdgeVelocity } from 'one-touch/interactions'
 * createEdgeVelocity()(30,200) // -200 units per second
 * ```
 */
export function createEdgeVelocity(options: EdgeScrollOptions = {}) {
  const {
    threshold = DEFAULTS.scroll.threshold,
    maxSpeed = DEFAULTS.scroll.maxSpeed,
    acceleration = DEFAULTS.scroll.acceleration,
  } = options

  if (
    ![threshold, maxSpeed, acceleration].every(Number.isFinite)
    || threshold <= 0
    || maxSpeed < 0
    || acceleration <= 0
  ) {
    throw new RangeError('Invalid edge velocity options')
  }

  return (position: number, extent: number) => {
    if (!Number.isFinite(position) || !Number.isFinite(extent) || extent <= 0) {
      return 0
    }

    const distance = Math.max(0, Math.min(position, extent - position))
    const band = Math.min(threshold, extent / 2)

    return distance >= band
      ? 0
      : Math.sign(position - extent / 2)
          * maxSpeed
          * (1 - distance / band) ** acceleration
  }
}

/**
 * Compute host-driven edge scrolling for one frame.
 * @param options - Edge velocity curve shared by both axes.
 * @returns A step taking viewport, pointer or null on release, and frame duration in ms. Apply the returned delta once.
 * @example
 * ```typescript
 * import { createAutoScroll } from 'one-touch/interactions'
 * createAutoScroll()({x:0,y:0,width:200,height:200},{x:0,y:100},10).x // -8
 * ```
 */
export function createAutoScroll(options: EdgeScrollOptions = {}) {
  const velocity = createEdgeVelocity(options)

  return (viewport: Rect, pointer: Point | null, deltaMs: number): Point => {
    if (!Number.isFinite(deltaMs) || deltaMs < 0) {
      throw new RangeError('Invalid frame duration')
    }

    if (!pointer) {
      return {
        x: 0,
        y: 0,
      }
    }

    assertInput(viewport, pointer)
    const seconds = deltaMs / MS_PER_SECOND

    return {
      x: velocity(pointer.x - viewport.x, viewport.width) * seconds,
      y: velocity(pointer.y - viewport.y, viewport.height) * seconds,
    }
  }
}
