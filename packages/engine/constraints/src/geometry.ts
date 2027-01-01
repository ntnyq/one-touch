import type { Point } from '@one-touch/math'

/**
 * Reject invalid input and capture coordinates independently of caller mutation.
 * @param point - Position in local coordinates.
 * @returns A detached point.
 */
export function copyPoint({ x, y }: Point): Point {
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    throw new RangeError('Invalid point')
  }

  return {
    x,
    y,
  }
}

/**
 * Snapshot a nonempty vertex list, including singleton paths.
 * @param points - Ordered vertices.
 * @returns A private copy for repeated queries.
 */
export function copyPoints(points: readonly Point[]) {
  const [first, ...rest] = Array.from(points, copyPoint)

  if (!first) {
    throw new RangeError('Missing vertices')
  }

  return [first, ...rest] as const
}
