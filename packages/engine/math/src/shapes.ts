import { getDistance } from './core.ts'
import { lerp } from './scalar.ts'
import type { Point } from './types.ts'
import { cross, subtract } from './vector.ts'

/**
 * A closed polygon needs at least three vertices.
 */
const MIN_POLYGON_VERTICES = 3

/**
 * Clamp an orthogonal projection to a finite segment.
 * @param a - Segment start.
 * @param b - Segment end.
 * @param point - Query position.
 * @returns Nearest position, including coincident endpoints.
 * @example
 * ```typescript
 * import { getClosestPointOnSegment } from 'one-touch/math'
 * getClosestPointOnSegment({x:0,y:0},{x:4,y:0},{x:2,y:3}) // {x:2,y:0}
 * ```
 */
export function getClosestPointOnSegment(a: Point, b: Point, point: Point) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  // Scale by the dominant component to avoid squaring large lengths and rounding diagonal unit vectors.
  const scale = Math.max(Math.abs(dx), Math.abs(dy))

  if (!scale) {
    return a
  }

  const x = dx / scale
  const y = dy / scale
  const fraction =
    (((point.x - a.x) / scale) * x + ((point.y - a.y) / scale) * y)
    / (x * x + y * y)

  if (fraction <= 0) {
    return a
  }

  return fraction >= 1
    ? b
    : {
        x: lerp(a.x, b.x, fraction),
        y: lerp(a.y, b.y, fraction),
      }
}

/**
 * Check a closed disk.
 * @param center - Circle center.
 * @param radius - Finite nonnegative radius.
 * @param point - Query position.
 * @returns Whether the point is inside or on the circle.
 * @example
 * ```typescript
 * import { containsCirclePoint } from 'one-touch/math'
 * containsCirclePoint({x:0,y:0},5,{x:3,y:4}) // true
 * ```
 */
export function containsCirclePoint(
  center: Point,
  radius: number,
  point: Point,
) {
  if (!Number.isFinite(radius) || radius < 0) {
    throw new RangeError('Invalid radius')
  }

  return getDistance(center, point) <= radius
}

/**
 * Check a collinear point against both endpoint ranges.
 * @param a - Start vertex.
 * @param b - End vertex.
 * @param point - Query position.
 * @returns Whether the projection lies on the finite segment.
 */
function isWithinSegmentBounds(a: Point, b: Point, point: Point) {
  return (
    point.x >= Math.min(a.x, b.x)
    && point.x <= Math.max(a.x, b.x)
    && point.y >= Math.min(a.y, b.y)
    && point.y <= Math.max(a.y, b.y)
  )
}

/**
 * Apply the even-odd rule to an implicitly closed polygon.
 * @param vertices - Ordered corners.
 * @param point - Query position.
 * @returns Boundary-inclusive membership, false below three vertices.
 * @example
 * ```typescript
 * import { containsPolygonPoint } from 'one-touch/math'
 * containsPolygonPoint([{x:0,y:0},{x:4,y:0},{x:0,y:4}],{x:1,y:1}) // true
 * ```
 */
export function containsPolygonPoint(vertices: readonly Point[], point: Point) {
  let a = vertices.at(-1)

  if (!a || vertices.length < MIN_POLYGON_VERTICES) {
    return false
  }

  let inside = false

  for (const b of vertices) {
    const side = cross(subtract(b, a), subtract(point, a))

    if (side === 0 && isWithinSegmentBounds(a, b, point)) {
      return true
    }

    // Use half-open vertical intervals to count shared vertices only once.
    if (a.y > point.y !== b.y > point.y && side > 0 === b.y > a.y) {
      inside = !inside
    }

    a = b
  }

  return inside
}
