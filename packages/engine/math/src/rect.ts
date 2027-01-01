import type { Point } from './types.ts'

/**
 * Axis-aligned rectangle with a top-left origin and nonnegative extents.
 */
export interface Rect extends Point {
  /**
   * Horizontal extent.
   */
  readonly width: number
  /**
   * Vertical extent.
   */
  readonly height: number
}

/**
 * Test a point against all four inclusive edges.
 * @param rect - Target in the same coordinates as the point.
 * @param point - Position to test.
 * @returns Whether the target contains the position.
 * @example
 * ```typescript
 * import { containsPoint } from 'one-touch/math'
 * containsPoint({x:0,y:0,width:10,height:10}, {x:5,y:0}) // true
 * ```
 */
export function containsPoint(rect: Rect, point: Point) {
  'worklet'

  return (
    point.x >= rect.x
    && point.x <= rect.x + rect.width
    && point.y >= rect.y
    && point.y <= rect.y + rect.height
  )
}

/**
 * Measure the shared area of two rectangles.
 * @param a - First rectangle.
 * @param b - Second rectangle.
 * @returns Zero for disjoint rectangles or touching edges.
 * @example
 * ```typescript
 * import { getIntersectionArea } from 'one-touch/math'
 * const box = {x:0,y:0,width:10,height:10}
 * getIntersectionArea(box, {...box,x:5}) // 50
 * ```
 */
export function getIntersectionArea(a: Rect, b: Rect) {
  'worklet'

  return (
    Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x))
    * Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y))
  )
}
/**
 * Enclose a point collection.
 * @param points - Positions in one coordinate space.
 * @returns Smallest enclosing rectangle or undefined for no points.
 * @example
 * ```typescript
 * import { getBoundingRect } from 'one-touch/math'
 * getBoundingRect([{x:1,y:2},{x:4,y:6}]) // {x:1,y:2,width:3,height:4}
 * ```
 */
export function getBoundingRect(points: readonly Point[]): Rect | undefined {
  'worklet'

  if (!points.length) {
    return undefined
  }

  let x = Infinity
  let y = Infinity
  let right = -Infinity
  let bottom = -Infinity

  for (const point of points) {
    x = Math.min(x, point.x)
    y = Math.min(y, point.y)
    right = Math.max(right, point.x)
    bottom = Math.max(bottom, point.y)
  }

  return {
    x,
    y,
    width: right - x,
    height: bottom - y,
  }
}

/**
 * Enclose both rectangles.
 * @param a - First rectangle.
 * @param b - Second rectangle.
 * @returns Smallest enclosing rectangle.
 * @example
 * ```typescript
 * import { getUnionRect } from 'one-touch/math'
 * const box={x:0,y:0,width:2,height:2}
 * getUnionRect(box,{...box,x:3}).width // 5
 * ```
 */
export function getUnionRect(a: Rect, b: Rect): Rect {
  'worklet'
  const x = Math.min(a.x, b.x)
  const y = Math.min(a.y, b.y)

  return {
    x,
    y,
    width: Math.max(a.x + a.width, b.x + b.width) - x,
    height: Math.max(a.y + a.height, b.y + b.height) - y,
  }
}

/**
 * Find the overlapping region.
 * @param a - First rectangle.
 * @param b - Second rectangle.
 * @returns Shared rectangle or undefined for zero area.
 * @example
 * ```typescript
 * import { getIntersectionRect } from 'one-touch/math'
 * const box={x:0,y:0,width:2,height:2}
 * getIntersectionRect(box,{...box,x:1})?.width // 1
 * ```
 */
export function getIntersectionRect(a: Rect, b: Rect): Rect | undefined {
  'worklet'
  const x = Math.max(a.x, b.x)
  const y = Math.max(a.y, b.y)
  const width = Math.min(a.x + a.width, b.x + b.width) - x
  const height = Math.min(a.y + a.height, b.y + b.height) - y

  return width > 0 && height > 0
    ? {
        x,
        y,
        width,
        height,
      }
    : undefined
}

/**
 * Test for positive overlap.
 * @param a - First rectangle.
 * @param b - Second rectangle.
 * @returns False for touching edges or zero extents.
 * @example
 * ```typescript
 * import { intersectsRect } from 'one-touch/math'
 * const box={x:0,y:0,width:2,height:2}
 * intersectsRect(box,{...box,x:2}) // false
 * ```
 */
export function intersectsRect(a: Rect, b: Rect) {
  'worklet'

  return getIntersectionRect(a, b) !== undefined
}
