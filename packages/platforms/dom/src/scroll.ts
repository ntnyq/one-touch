import type { Point } from '@one-touch/core'
import { SCROLL_AXIS, SCROLL_PROPERTY } from './constants.ts'
import type { ScrollProperty } from './types.ts'

/**
 * Shared registry key for press identity across the manager and DOM scroll adapter.
 */
const PRESS_SYMBOL = Symbol.for('one-touch.press')

/**
 * Preserve fractional CSS pixels lost when a browser rounds a scroll write.
 * A new press or an external scroll invalidates the corresponding offset.
 */
const offsets = new WeakMap<
  object,
  { press?: symbol | undefined } & Partial<
    Record<ScrollProperty, { actual: number; target: number }>
  >
>()

/**
 * Reset rounded positions on the first visit of each routed press.
 * @param element - Scroller whose fractional offsets are cached.
 * @param delta - Original routed delta or a standalone movement.
 */
function beginScroll(element: object, delta: Point) {
  // A parent may receive its first routed delta midway through a press.
  const press =
    PRESS_SYMBOL in delta && typeof delta[PRESS_SYMBOL] === 'symbol'
      ? delta[PRESS_SYMBOL]
      : undefined

  if (
    offsets.get(element)?.press !== press
    || (!press && !delta.x && !delta.y)
  ) {
    offsets.set(element, {
      press,
    })
  }
}

/**
 * Scroll an LTR container along the dominant finger axis and return consumed
 * finger displacement for createNestedGesture. Suppress cross-axis jitter
 * while scrolling. Leave a perpendicular drag to the next candidate.
 * @param element - Synchronously scrolling element with nonnegative offsets.
 * @param delta - Finger movement in CSS pixels.
 * @param axis - Optional allowed direction. Omit to follow the dominant axis.
 * @returns Signed displacement including suppressed cross-axis movement.
 * @example
 * ```typescript
 * import { consumeScroll } from 'one-touch/dom'
 * consumeScroll(document.documentElement, { x: 0, y: -20 }, 'y')
 * ```
 */
export function consumeScroll(
  element: {
    /**
     * Horizontal position in CSS pixels.
     */
    scrollLeft: number
    /**
     * Vertical position in CSS pixels.
     */
    scrollTop: number
    /**
     * Full content width.
     */
    readonly scrollWidth: number
    /**
     * Full content height.
     */
    readonly scrollHeight: number
    /**
     * Visible width.
     */
    readonly clientWidth: number
    /**
     * Visible height.
     */
    readonly clientHeight: number
  },
  delta: Point,
  axis?: keyof Point,
): Point {
  if (!isValidScrollDelta(delta)) {
    return {
      x: 0,
      y: 0,
    }
  }

  beginScroll(element, delta)

  if (!delta.x && !delta.y) {
    return delta
  }

  const horizontal = Math.abs(delta.x) >= Math.abs(delta.y)
  const direction = horizontal ? SCROLL_AXIS.x : SCROLL_AXIS.y

  if (axis && axis !== direction) {
    return {
      x: 0,
      y: 0,
    }
  }

  const key = SCROLL_PROPERTY[direction]
  const limit = Math.max(
    0,
    horizontal
      ? element.scrollWidth - element.clientWidth
      : element.scrollHeight - element.clientHeight,
  )

  return applyScroll(
    element,
    {
      key,
      limit,
    },
    delta,
    direction,
  )
}

/**
 * Track the logical position across browser rounding.
 * @param element - Synchronous scroller.
 * @param bounds - Offset property and geometric limit.
 * @param delta - Finger movement in CSS pixels.
 * @param direction - Dominant axis.
 * @returns Movement consumed up to the geometric edge.
 */
function applyScroll(
  element: { scrollLeft: number; scrollTop: number },
  { key, limit }: { key: ScrollProperty; limit: number },
  delta: Point,
  direction: keyof Point,
) {
  const cache = offsets.get(element) ?? {}
  const previous = cache[key]
  const before =
    previous && previous.actual === element[key]
      ? Math.min(limit, previous.target)
      : Math.min(limit, Math.max(0, element[key]))
  const distance = delta[direction]
  const requested = before - distance
  const next = Math.min(limit, Math.max(0, requested))
  const tolerance = Number.EPSILON * Math.max(1, limit) * 8

  if (next === before) {
    return {
      x: 0,
      y: 0,
    }
  }

  const target = element

  target[key] = next
  cache[key] = {
    actual: element[key],
    target: next,
  }
  offsets.set(element, cache)

  // Only a geometric boundary produces a remainder, independent of pixel rounding.
  return Math.abs(requested - next) <= tolerance
    ? delta
    : {
        ...delta,
        [direction]: Math.max(
          Math.min(0, distance),
          Math.min(Math.max(0, distance), before - next),
        ),
      }
}

/**
 * Reject malformed input before accessing the scroll cache or element layout.
 * @param delta - Unchecked displacement from the host.
 * @returns Whether both components can be applied safely.
 */
function isValidScrollDelta(delta: Point | null | undefined) {
  return Number.isFinite(delta?.x) && Number.isFinite(delta?.y)
}
