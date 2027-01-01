import { getDistance } from '@one-touch/math'
import type { Point } from '@one-touch/math'
import { createTransformMapper, snap } from '@one-touch/physics'
import { DEFAULTS } from './constants.ts'
import { copyPoint, copyPoints } from './geometry.ts'
import type { Constraint } from './types.ts'

/**
 * Check an inclusive distance threshold once per constraint.
 * @param tolerance - Maximum correction in local units.
 */
function assertTolerance(tolerance: number) {
  if (!(tolerance >= 0)) {
    throw new RangeError('Invalid tolerance')
  }
}

/**
 * Round each coordinate independently relative to zero.
 * @param grid - Nonnegative spacing. Zero or omitted disables that axis.
 * @returns A grid projection.
 * @example
 * ```typescript
 * import { snapToGrid } from 'one-touch/constraints'
 * snapToGrid({x:5})({x:4,y:3}) // {x:5,y:3}
 * ```
 */
export function snapToGrid(grid: Partial<Point>): Constraint<Point> {
  const { x, y } = {
    ...DEFAULTS.grid,
    ...grid,
  }

  if (![x, y].every(v => Number.isFinite(v) && v >= 0)) {
    throw new RangeError('Invalid grid')
  }

  return point => {
    const p = copyPoint(point)

    return {
      x: x ? Math.round(p.x / x) * x : p.x,
      y: y ? Math.round(p.y / y) * y : p.y,
    }
  }
}

/**
 * Select the first closest anchor within reach.
 * @param anchors - Nonempty list of targets.
 * @param tolerance - Inclusive distance in local units.
 * @returns A point constraint.
 * @example
 * ```typescript
 * import { snapToAnchors } from 'one-touch/constraints'
 * snapToAnchors([{x:1,y:2}],2)({x:2,y:2}) // {x:1,y:2}
 * ```
 */
export function snapToAnchors(
  anchors: readonly Point[],
  tolerance: number,
): Constraint<Point> {
  const targets = copyPoints(anchors)

  assertTolerance(tolerance)

  return point => {
    const p = copyPoint(point)
    let best = p
    let distance = Infinity

    for (const target of targets) {
      const next = getDistance(target, p)

      if (next <= tolerance && next < distance) {
        distance = next
        best = target
      }
    }

    return copyPoint(best)
  }
}

/**
 * Align each coordinate independently to its nearest guide.
 * @param guides - Vertical x and horizontal y positions.
 * @param tolerance - Inclusive distance in local units.
 * @returns A guide constraint.
 * @example
 * ```typescript
 * import { snapToGuides } from 'one-touch/constraints'
 * snapToGuides({y:[5]},1)({x:2,y:4}) // {x:2,y:5}
 * ```
 */
export function snapToGuides(
  guides: { x?: readonly number[]; y?: readonly number[] },
  tolerance: number,
): Constraint<Point> {
  assertTolerance(tolerance)
  const x = Array.from(guides.x ?? [])
  const y = Array.from(guides.y ?? [])

  if (!x.every(Number.isFinite) || !y.every(Number.isFinite)) {
    throw new RangeError('Invalid guides')
  }

  function align(value: number, targets: number[]) {
    const nearest = targets.length ? snap(value, targets) : value

    return Math.abs(nearest - value) <= tolerance ? nearest : value
  }

  return point => {
    const p = copyPoint(point)

    return {
      x: align(p.x, x),
      y: align(p.y, y),
    }
  }
}

/**
 * Snap a continuous angle while retaining completed turns.
 * @param angles - Target orientations in degrees.
 * @param tolerance - Inclusive correction from 0 to 180 degrees.
 * @returns An angle constraint.
 * @example
 * ```typescript
 * import { snapToAngles } from 'one-touch/constraints'
 * snapToAngles([90],5)(448) // 450
 * ```
 */
export function snapToAngles(
  angles: readonly number[],
  tolerance: number,
): Constraint<number> {
  const map = createTransformMapper({
    snapAngles: angles,
    snapTolerance: tolerance,
    origin: DEFAULTS.origin,
  })

  return rotation =>
    map({
      rotation,
      scale: 1,
      center: DEFAULTS.origin,
    }).rotation
}
