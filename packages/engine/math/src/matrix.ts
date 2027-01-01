import type { Rect } from './rect.ts'
import type { Matrix, Point } from './types.ts'

/**
 * Reverse an affine mapping. Singular or non-finite inverses throw RangeError.
 * @param matrix - Forward mapping.
 * @returns Inverse coefficients.
 * @example
 * ```typescript
 * import { invertMatrix } from 'one-touch/math'
 * invertMatrix([1,0,0,1,3,4]) // [1,0,0,1,-3,-4]
 * ```
 */
export function invertMatrix(matrix: Matrix): Matrix {
  'worklet'
  const [a, b, c, d, e, f] = matrix
  const det = a * d - b * c
  const inverse: Matrix = [
    d / det,
    -b / det,
    -c / det,
    a / det,
    (c * f - d * e) / det,
    (b * e - a * f) / det,
  ]

  if (!det || !Number.isFinite(det) || !inverse.every(Number.isFinite)) {
    throw new RangeError('Invalid affine matrix')
  }

  return inverse
}

/**
 * Compose two affine mappings.
 * @param left - Mapping applied last.
 * @param right - Mapping applied first.
 * @returns The product left × right.
 * @example
 * ```typescript
 * import { multiplyMatrix } from 'one-touch/math'
 * multiplyMatrix([2,0,0,2,0,0],[1,0,0,1,3,4]) // [2,0,0,2,6,8]
 * ```
 */
export function multiplyMatrix(left: Matrix, right: Matrix): Matrix {
  'worklet'
  const [a, b, c, d, e, f] = left
  const [xx, yx, xy, yy, x, y] = right

  return [
    a * xx + c * yx,
    b * xx + d * yx,
    a * xy + c * yy,
    b * xy + d * yy,
    a * x + c * y + e,
    b * x + d * y + f,
  ]
}

/**
 * Apply an affine mapping.
 * @param matrix - Canvas coefficients.
 * @param point - Source coordinates.
 * @returns Mapped point.
 * @example
 * ```typescript
 * import { transformPoint } from 'one-touch/math'
 * transformPoint([2,0,0,2,3,4], {x:1,y:2}) // {x:5,y:8}
 * ```
 */
export function transformPoint(matrix: Matrix, point: Point): Point {
  'worklet'
  const [a, b, c, d, e, f] = matrix

  return {
    x: a * point.x + c * point.y + e,
    y: b * point.x + d * point.y + f,
  }
}

/**
 * Map all four corners of a rectangle.
 * @param matrix - Affine mapping.
 * @param rect - Source bounds.
 * @returns Axis-aligned bounds in destination coordinates.
 * @example
 * ```typescript
 * import { transformRect } from 'one-touch/math'
 * transformRect([0,1,-1,0,0,0], {x:0,y:0,width:3,height:2}) // {x:-2,y:0,width:2,height:3}
 * ```
 */
export function transformRect(matrix: Matrix, rect: Rect): Rect {
  'worklet'
  const [a, b, c, d] = matrix
  const { x, y } = transformPoint(matrix, rect)
  // Each transformed edge contributes independently to the extreme corners.
  const xx = a * rect.width
  const xy = c * rect.height
  const yx = b * rect.width
  const yy = d * rect.height

  return {
    x: x + Math.min(0, xx) + Math.min(0, xy),
    y: y + Math.min(0, yx) + Math.min(0, yy),
    width: Math.abs(xx) + Math.abs(xy),
    height: Math.abs(yx) + Math.abs(yy),
  }
}
