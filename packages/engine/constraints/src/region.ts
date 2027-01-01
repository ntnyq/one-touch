import { TURN_DEGREES } from '@one-touch/math'
import type { Point, Rect } from '@one-touch/math'
import { getClosestPoint } from '@one-touch/path'
import { AXIS, DEFAULTS } from './constants.ts'
import { copyPoint, copyPoints } from './geometry.ts'
import type { Axis, Constraint } from './types.ts'

/**
 * A closed polygon needs at least three vertices.
 */
const MIN_VERTICES = 3

/**
 * Keep positions inside a rectangle including its edges.
 * @param bounds - Finite rectangle with nonnegative extents.
 * @returns A point constraint.
 * @example
 * ```typescript
 * import { restrictBounds } from 'one-touch/constraints'
 * restrictBounds({x:0,y:0,width:2,height:2})({x:3,y:1}) // {x:2,y:1}
 * ```
 */
export function restrictBounds(bounds: Rect): Constraint<Point> {
  const { x, y } = copyPoint(bounds)
  const { width, height } = bounds

  if (![width, height].every(v => Number.isFinite(v) && v >= 0)) {
    throw new RangeError('Invalid bounds')
  }

  return point => {
    const p = copyPoint(point)

    return {
      x: Math.max(x, Math.min(x + width, p.x)),
      y: Math.max(y, Math.min(y + height, p.y)),
    }
  }
}

/**
 * Lock the perpendicular coordinate.
 * @param axis - Free coordinate.
 * @param origin - Point on the axis, defaulting to the origin.
 * @returns An axis projection.
 * @example
 * ```typescript
 * import { restrictAxis } from 'one-touch/constraints'
 * restrictAxis('x')({x:2,y:3}) // {x:2,y:0}
 * ```
 */
export function restrictAxis(
  axis: Axis,
  origin: Point = DEFAULTS.origin,
): Constraint<Point> {
  const { x, y } = copyPoint(origin)

  if (!Object.values(AXIS).includes(axis)) {
    throw new RangeError('Invalid axis')
  }

  return point => {
    const p = copyPoint(point)

    return axis === AXIS.x
      ? {
          x: p.x,
          y,
        }
      : {
          x,
          y: p.y,
        }
  }
}

/**
 * Project onto an infinite line.
 * @param angle - Clockwise degrees from positive x in screen coordinates.
 * @param origin - Point on the line, defaulting to the origin.
 * @returns An orthogonal projection.
 * @example
 * ```typescript
 * import { restrictLine } from 'one-touch/constraints'
 * restrictLine(0)({x:3,y:1}) // {x:3,y:0}
 * ```
 */
export function restrictLine(
  angle: number,
  origin: Point = DEFAULTS.origin,
): Constraint<Point> {
  if (!Number.isFinite(angle)) {
    throw new RangeError('Invalid line angle')
  }

  const { x, y } = copyPoint(origin)
  const radians = ((angle % TURN_DEGREES.half) * Math.PI) / TURN_DEGREES.half
  const dx = Math.cos(radians)
  const dy = Math.sin(radians)

  return point => {
    const p = copyPoint(point)
    const length = (p.x - x) * dx + (p.y - y) * dy

    return {
      x: x + length * dx,
      y: y + length * dy,
    }
  }
}

/**
 * Project a point radially, retaining interior points for a disk.
 * @param center - Circle center.
 * @param radius - Finite nonnegative radius.
 * @param filled - Allow the interior.
 * @returns A disk or circumference constraint.
 */
function createRadialConstraint(
  center: Point,
  radius: number,
  filled: boolean,
): Constraint<Point> {
  const { x, y } = copyPoint(center)

  if (!Number.isFinite(radius) || radius < 0) {
    throw new RangeError('Invalid radius')
  }

  return point => {
    const p = copyPoint(point)
    const dx = p.x - x
    const dy = p.y - y
    const distance = Math.hypot(dx, dy)

    if (filled && distance <= radius) {
      return p
    }

    if (!distance) {
      return {
        x: x + radius,
        y,
      }
    }

    return {
      x: x + (dx / distance) * radius,
      y: y + (dy / distance) * radius,
    }
  }
}

/**
 * Keep positions inside a closed disk.
 * @param center - Disk center.
 * @param radius - Nonnegative radius.
 * @returns A radial constraint.
 * @example
 * ```typescript
 * import { restrictCircle } from 'one-touch/constraints'
 * restrictCircle({x:0,y:0},2)({x:3,y:0}) // {x:2,y:0}
 * ```
 */
export function restrictCircle(center: Point, radius: number) {
  return createRadialConstraint(center, radius, true)
}

/**
 * Project onto the circumference, choosing the rightmost point at the center.
 * @param center - Circle center.
 * @param radius - Nonnegative radius.
 * @returns A radial projection.
 * @example
 * ```typescript
 * import { restrictCircumference } from 'one-touch/constraints'
 * restrictCircumference({x:0,y:0},2)({x:1,y:0}) // {x:2,y:0}
 * ```
 */
export function restrictCircumference(center: Point, radius: number) {
  return createRadialConstraint(center, radius, false)
}

/**
 * Project onto the nearest segment in traversal order.
 * @param points - At least one vertex.
 * @returns A projection including both endpoints.
 * @example
 * ```typescript
 * import { restrictPath } from 'one-touch/constraints'
 * restrictPath([{x:1,y:0}])({x:3,y:1}) // {x:1,y:0}
 * ```
 */
export function restrictPath(points: readonly Point[]): Constraint<Point> {
  const vertices = copyPoints(points)

  return point => copyPoint(getClosestPoint(vertices, point) ?? vertices[0])
}

/**
 * Keep interior points and project exterior points to the closest edge.
 * @param points - At least three vertices, closed implicitly using even-odd fill.
 * @returns A polygon constraint.
 * @example
 * ```typescript
 * import { restrictPolygon } from 'one-touch/constraints'
 * restrictPolygon([{x:0,y:0},{x:4,y:0},{x:0,y:4}])({x:1,y:1}) // {x:1,y:1}
 * ```
 */
export function restrictPolygon(points: readonly Point[]): Constraint<Point> {
  if (points.length < MIN_VERTICES) {
    throw new RangeError('Missing polygon vertices')
  }

  const vertices = copyPoints(points)
  const closed = [...vertices, vertices[0]]

  return point => {
    const { x, y } = copyPoint(point)
    let inside = false

    // Half-open edge crossings count a shared vertex only once.
    let a = vertices[0]

    for (const b of closed) {
      if (
        a.y > y !== b.y > y
        && x < a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y)
      ) {
        inside = !inside
      }

      a = b
    }

    return inside
      ? {
          x,
          y,
        }
      : copyPoint(getClosestPoint(closed, point) ?? vertices[0])
  }
}
