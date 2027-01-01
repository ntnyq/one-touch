import { TURN_DEGREES } from './constants.ts'
import type { Matrix, Point } from './types.ts'

/**
 * Compute Euclidean distance.
 * @param a - Start point.
 * @param b - End point.
 * @returns Distance in input units.
 * @example
 * ```typescript
 * import { getDistance } from 'one-touch/math'
 * getDistance({ x: 0, y: 0 }, { x: 3, y: 4 }) // 5
 * ```
 */
export function getDistance(a: Point, b: Point): number {
  'worklet'

  return Math.hypot(b.x - a.x, b.y - a.y)
}

/**
 * Compute the angle from the positive horizontal axis in screen coordinates.
 * @param a - Start point.
 * @param b - End point.
 * @returns Clockwise degrees from -180 to 180, or zero for coincident points.
 * @example
 * ```typescript
 * import { getAngle } from 'one-touch/math'
 * getAngle({ x: 0, y: 0 }, { x: 0, y: 1 }) // 90
 * ```
 */
export function getAngle(a: Point, b: Point): number {
  'worklet'

  if (a.x === b.x && a.y === b.y) {
    return 0
  }

  return (Math.atan2(b.y - a.y, b.x - a.x) * TURN_DEGREES.half) / Math.PI
}

/**
 * Compute the arithmetic mean of contact positions.
 * @param points - Points in one coordinate system.
 * @returns The center or undefined for an empty collection.
 * @example
 * ```typescript
 * import { getCenter } from 'one-touch/math'
 * getCenter([{ x: 1, y: 2 }, { x: 3, y: 4 }]) // { x: 2, y: 3 }
 * ```
 */
export function getCenter(points: readonly Point[]): Point | undefined {
  'worklet'

  if (!points.length) {
    return undefined
  }

  if (points.length === 1 && points[0]) {
    return {
      x: points[0].x,
      y: points[0].y,
    }
  }

  let x = 0
  let y = 0

  for (const point of points) {
    x += point.x
    y += point.y
  }

  return {
    x: x / points.length,
    y: y / points.length,
  }
}

/**
 * Apply a screen-space similarity transform after an existing matrix.
 * @param matrix - Accumulated mapping from original to screen coordinates.
 * @param from - Previous contact center.
 * @param to - Current contact center.
 * @param change - Incremental transform for this frame.
 * @param change.deltaScale - Factor applied to the previous scale.
 * @param change.deltaRotation - Clockwise angle in degrees since the previous frame.
 * @returns A matrix that moves the previous pivot to the current center.
 * @example
 * ```typescript
 * import { composeTransform } from 'one-touch/math'
 * const pivot = { x: 10, y: 0 }
 * composeTransform([1, 0, 0, 1, 0, 0], pivot, pivot, { deltaScale: 2, deltaRotation: 0 }) // [2, 0, 0, 2, -10, 0]
 * ```
 */
export function composeTransform(
  matrix: Matrix,
  from: Point,
  to: Point,
  change: { deltaScale: number; deltaRotation: number },
): Matrix {
  'worklet'

  const { deltaScale: scale, deltaRotation: rotation } = change
  const [a, b, c, d, e, f] = matrix

  // Pure translation keeps the existing linear mapping, even after a pinch.
  if (rotation === 0 && scale === 1) {
    return [a, b, c, d, e - from.x + to.x, f - from.y + to.y]
  }

  const radians = (rotation * Math.PI) / TURN_DEGREES.half
  const x = Math.cos(radians) * scale
  const y = Math.sin(radians) * scale

  // Shift the old center to the origin before rotating and scaling.
  return [
    x * a - y * b,
    y * a + x * b,
    x * c - y * d,
    y * c + x * d,
    x * (e - from.x) - y * (f - from.y) + to.x,
    y * (e - from.x) + x * (f - from.y) + to.y,
  ]
}
