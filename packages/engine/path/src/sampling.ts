import { getClosestPointOnSegment, getDistance } from '@one-touch/math'
import type { Point } from '@one-touch/math'
import {
  getVertex,
  assertPoints,
  assertTolerance,
  interpolate,
} from './geometry.ts'

/**
 * Limit the number of samples a tiny spacing can allocate in one call.
 */
const MAX_SAMPLES = 1_000_000

/**
 * Walk the polyline by arc length.
 * @param points - Ordered polyline vertices.
 * @param length - Finite distance from the start.
 * @returns Position clamped to the endpoints or undefined for empty input.
 * @example
 * ```typescript
 * import { getPointAtLength } from '@one-touch/path'
 * const points = [{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 3 }]
 * getPointAtLength(points, 4) // { x: 3, y: 1 }
 * ```
 */
export function getPointAtLength(points: readonly Point[], length: number) {
  assertPoints(points)

  if (!Number.isFinite(length)) {
    throw new RangeError('Expected finite length')
  }

  if (length <= 0) {
    return points[0]
  }

  let remaining = length

  for (let i = 1; i < points.length; i++) {
    const a = getVertex(points, i - 1)
    const b = getVertex(points, i)
    const distance = getDistance(a, b)

    if (remaining <= distance) {
      return interpolate(a, b, remaining / distance)
    }

    remaining -= distance
  }

  return points.at(-1)
}

/**
 * Sample by cumulative distance.
 * @param points - Ordered polyline vertices.
 * @param spacing - Positive finite distance between samples.
 * @returns Equally spaced positions including the final endpoint.
 * @example
 * ```typescript
 * import { resamplePath } from '@one-touch/path'
 * const points = [{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 3 }]
 * resamplePath(points, 2) // 4 points
 * ```
 */
export function resamplePath(
  points: readonly Point[],
  spacing: number,
): Point[] {
  assertPoints(points)

  if (!Number.isFinite(spacing) || spacing <= 0) {
    throw new RangeError('Expected positive finite spacing')
  }

  if (!points.length) {
    return []
  }

  const result = [getVertex(points, 0)]
  let length = 0

  for (let i = 1; i < points.length; i++) {
    const a = getVertex(points, i - 1)
    const b = getVertex(points, i)
    const distance = getDistance(a, b)

    if (!distance) {
      continue
    }

    const end = length + distance

    if (!Number.isFinite(end) || Math.ceil(end / spacing) >= MAX_SAMPLES) {
      throw new RangeError('Too many path samples')
    }

    // Keep a single distance grid across corners and reserve the final endpoint.
    while (result.length * spacing < end) {
      result.push(
        interpolate(a, b, (result.length * spacing - length) / distance),
      )
    }

    length = end
  }

  if (length > 0) {
    result.push(getVertex(points, -1))
  }

  return result
}

/**
 * Reduce local jitter.
 * @param points - Ordered polyline vertices.
 * @returns One triangular smoothing pass with fixed endpoints.
 * @example
 * ```typescript
 * import { smoothPath } from '@one-touch/path'
 * const points = [{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 3 }]
 * smoothPath(points) // middle point { x: 2.25, y: 0.75 }
 * ```
 */
export function smoothPath(points: readonly Point[]): Point[] {
  assertPoints(points)

  return points.map((point, i) => {
    const before = points[i - 1]
    const after = points[i + 1]

    if (!before || !after) {
      return point
    }

    // A triangular filter gives the center twice the weight of each neighbor.
    return interpolate(point, interpolate(before, after, 0.5), 0.5)
  })
}

/**
 * Discard redundant vertices.
 * @param points - Ordered polyline vertices.
 * @param tolerance - Maximum deviation from a retained segment.
 * @returns Vertices retained by Ramer–Douglas–Peucker simplification.
 * @example
 * ```typescript
 * import { simplifyPath } from '@one-touch/path'
 * const points = [{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 3 }]
 * simplifyPath(points, 3) // 2 endpoints
 * ```
 */
export function simplifyPath(
  points: readonly Point[],
  tolerance: number,
): Point[] {
  assertPoints(points)
  assertTolerance(tolerance)

  if (points.length <= 2) {
    return [...points]
  }

  const keep = new Set([0, points.length - 1])
  // Use an explicit stack so long strokes cannot exhaust the call stack.
  const ranges: [number, number][] = [[0, points.length - 1]]

  while (ranges.length) {
    const range = ranges.pop()

    if (!range) {
      break
    }

    const [start, end] = range
    const a = getVertex(points, start)
    const b = getVertex(points, end)
    let max = tolerance
    let split = start

    for (let i = start + 1; i < end; i++) {
      const point = getVertex(points, i)
      const distance = getDistance(point, getClosestPointOnSegment(a, b, point))

      if (distance > max) {
        max = distance
        split = i
      }
    }

    if (split !== start) {
      keep.add(split)
      ranges.push([start, split], [split, end])
    }
  }

  return points.filter((_, index) => keep.has(index))
}
