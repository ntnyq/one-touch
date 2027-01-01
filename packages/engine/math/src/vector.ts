import type { Point } from './types.ts'

/**
 * Compute the sum of two vectors.
 * @param a - First vector.
 * @param b - Second vector.
 * @returns The sum.
 * @example
 * ```typescript
 * import { add } from 'one-touch/math'
 * add({x:1,y:2},{x:3,y:4}) // {x:4,y:6}
 * ```
 */
export function add(a: Point, b: Point) {
  return {
    x: a.x + b.x,
    y: a.y + b.y,
  }
}

/**
 * Compute the difference of two vectors.
 * @param a - First vector.
 * @param b - Second vector.
 * @returns The difference.
 * @example
 * ```typescript
 * import { subtract } from 'one-touch/math'
 * subtract({x:1,y:2},{x:3,y:4}) // {x:-2,y:-2}
 * ```
 */
export function subtract(a: Point, b: Point) {
  return {
    x: a.x - b.x,
    y: a.y - b.y,
  }
}

/**
 * Compute the dot product of two vectors.
 * @param a - First vector.
 * @param b - Second vector.
 * @returns The dot product.
 * @example
 * ```typescript
 * import { dot } from 'one-touch/math'
 * dot({x:1,y:2},{x:3,y:4}) // 11
 * ```
 */
export function dot(a: Point, b: Point) {
  return a.x * b.x + a.y * b.y
}

/**
 * Compute the signed planar cross product of two vectors.
 * @param a - First vector.
 * @param b - Second vector.
 * @returns The signed planar cross product.
 * @example
 * ```typescript
 * import { cross } from 'one-touch/math'
 * cross({x:1,y:2},{x:3,y:4}) // -2
 * ```
 */
export function cross(a: Point, b: Point) {
  return a.x * b.y - a.y * b.x
}

/**
 * Scale both components.
 * @param vector - Input vector.
 * @param scalar - Signed scale factor.
 * @returns Scaled vector.
 * @example
 * ```typescript
 * import { multiply } from 'one-touch/math'
 * multiply({x:1,y:2},3) // {x:3,y:6}
 * ```
 */
export function multiply(vector: Point, scalar: number) {
  return {
    x: vector.x * scalar,
    y: vector.y * scalar,
  }
}

/**
 * Preserve direction and remove magnitude.
 * @param vector - Input vector.
 * @returns A unit vector or zero for zero length.
 * @example
 * ```typescript
 * import { normalize } from 'one-touch/math'
 * normalize({x:3,y:4}) // {x:0.6,y:0.8}
 * ```
 */
export function normalize(vector: Point) {
  const scale = Math.max(Math.abs(vector.x), Math.abs(vector.y))

  if (!scale) {
    return {
      x: 0,
      y: 0,
    }
  }

  const x = vector.x / scale
  const y = vector.y / scale
  const length = Math.hypot(x, y)

  return {
    x: x / length,
    y: y / length,
  }
}
