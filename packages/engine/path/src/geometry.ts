import {
  getClosestPointOnSegment,
  getDistance,
  getAngle,
  getBoundingRect,
  lerp,
} from '@one-touch/math'
import type { Point } from '@one-touch/math'
import { DEFAULTS } from './constants.ts'

/**
 * Read a vertex at a known position inside a nonempty range.
 * @param points - Validated vertices.
 * @param index - Negative indices count from the end.
 * @returns The requested vertex.
 */
export function getVertex(points: readonly Point[], index: number) {
  const point = points.at(index)

  if (!point) {
    throw new RangeError('Missing path vertex')
  }

  return point
}

/**
 * Reject nonfinite coordinates before distance calculations.
 * @param points - Input vertices or query positions.
 */
export function assertPoints(points: readonly Point[]) {
  for (const point of points) {
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
      throw new RangeError('Expected finite coordinates')
    }
  }
}

/**
 * Check a distance threshold in local units.
 * @param value - Inclusive tolerance.
 */
export function assertTolerance(value: number) {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError('Expected a finite nonnegative tolerance')
  }
}

/**
 * Interpolate between two vertices.
 * @param a - Segment start.
 * @param b - Segment end.
 * @param t - Fraction along the segment.
 * @returns Interpolated position.
 */
export function interpolate(a: Point, b: Point, t: number): Point {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
  }
}

/**
 * Measure an open polyline.
 * @param points - Ordered polyline vertices.
 * @returns Total segment length, zero for an empty path.
 * @example
 * ```typescript
 * import { getPathLength } from '@one-touch/path'
 * const points = [{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 3 }]
 * getPathLength(points) // 6
 * ```
 */
export function getPathLength(points: readonly Point[]) {
  assertPoints(points)
  let length = 0

  for (let i = 1; i < points.length; i++) {
    length += getDistance(getVertex(points, i - 1), getVertex(points, i))
  }

  return length
}

/**
 * Enclose all vertices.
 * @param points - Ordered polyline vertices.
 * @returns Enclosing rectangle or undefined for empty input.
 * @example
 * ```typescript
 * import { getPathBounds } from '@one-touch/path'
 * const points = [{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 3 }]
 * getPathBounds(points) // { x: 0, y: 0, width: 3, height: 3 }
 * ```
 */
export function getPathBounds(points: readonly Point[]) {
  assertPoints(points)

  return getBoundingRect(points)
}

/**
 * Measure net displacement direction.
 * @param points - Ordered polyline vertices.
 * @returns Screen angle in degrees from first to last, zero for coincident endpoints or undefined below two vertices.
 * @example
 * ```typescript
 * import { getPathDirection } from '@one-touch/path'
 * const points = [{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 3 }]
 * getPathDirection(points) // 45
 * ```
 */
export function getPathDirection(points: readonly Point[]) {
  assertPoints(points)

  return points.length < 2
    ? undefined
    : getAngle(getVertex(points, 0), getVertex(points, -1))
}

/**
 * Compare the first and last positions.
 * @param points - Ordered polyline vertices.
 * @param tolerance - Inclusive endpoint distance, default zero.
 * @returns Whether at least three vertices have endpoints within tolerance.
 * @example
 * ```typescript
 * import { isClosedPath } from '@one-touch/path'
 * const points = [{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 3 }]
 * isClosedPath(points, 5) // true
 * ```
 */
export function isClosedPath(
  points: readonly Point[],
  tolerance = DEFAULTS.closure.tolerance,
) {
  assertPoints(points)
  assertTolerance(tolerance)

  return (
    points.length >= 3
    && getDistance(getVertex(points, 0), getVertex(points, -1)) <= tolerance
  )
}

/**
 * Sum oriented triangle areas.
 * @param points - Ordered polyline vertices.
 * @returns Implicitly closed area, positive clockwise in screen coordinates.
 * @example
 * ```typescript
 * import { getSignedArea } from '@one-touch/path'
 * const points = [{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 3 }]
 * getSignedArea(points) // 4.5
 * ```
 */
export function getSignedArea(points: readonly Point[]) {
  assertPoints(points)
  let sum = 0

  if (points.length < 3) {
    return 0
  }

  const origin = getVertex(points, 0)

  // Translate to the first vertex to reduce cancellation far from the origin.
  for (let i = 2; i < points.length; i++) {
    const a = getVertex(points, i - 1)
    const b = getVertex(points, i)

    sum +=
      (a.x - origin.x) * (b.y - origin.y) - (a.y - origin.y) * (b.x - origin.x)
  }

  return sum / 2
}

/**
 * Project onto each segment in traversal order.
 * @param points - Ordered polyline vertices.
 * @param point - Position in path coordinates.
 * @returns Nearest segment projection or undefined for empty input.
 * @example
 * ```typescript
 * import { getClosestPoint } from '@one-touch/path'
 * const points = [{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 3 }]
 * getClosestPoint(points, { x: 1, y: 1 }) // { x: 1, y: 0 }
 * ```
 */
export function getClosestPoint(
  points: readonly Point[],
  point: Point,
): Point | undefined {
  assertPoints(points)
  assertPoints([point])
  let best = points[0]
  let distance = Infinity

  for (let i = 1; i < points.length; i++) {
    const candidate = getClosestPointOnSegment(
      getVertex(points, i - 1),
      getVertex(points, i),
      point,
    )
    const next = getDistance(candidate, point)

    if (next < distance) {
      distance = next
      best = candidate
    }
  }

  return best
}
