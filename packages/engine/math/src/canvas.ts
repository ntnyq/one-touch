import { invertMatrix, transformPoint } from './matrix.ts'
import type { Matrix, Point } from './types.ts'

/**
 * Capture a viewport-to-scene mapping for a Canvas or WebGL surface.
 * @param options - CSS offsets (default zero), positive backing pixels per CSS
 * pixel (default one) and the scene-to-backing affine matrix (default identity).
 * @returns A point mapper for gesture options.
 * @throws RangeError for invalid geometry or a singular matrix.
 * @example
 * ```typescript
 * import { createCanvasMapper } from 'one-touch/math'
 * const map = createCanvasMapper({ left: 10, pixelRatio: 2 })
 * map({ x: 15, y: 3 }) // { x: 10, y: 6 }
 * ```
 */
export function createCanvasMapper(
  options: {
    /**
     * Left edge of the surface in viewport CSS pixels.
     * @default 0
     */
    left?: number
    /**
     * Top edge of the surface in viewport CSS pixels.
     * @default 0
     */
    top?: number
    /**
     * Positive number of backing pixels per CSS pixel.
     * @default 1
     */
    pixelRatio?: number
    /**
     * Invertible affine mapping from scene coordinates to backing pixels.
     * @default [1, 0, 0, 1, 0, 0]
     */
    matrix?: Matrix
  } = {},
) {
  const {
    left = 0,
    top = 0,
    pixelRatio = 1,
    matrix = [1, 0, 0, 1, 0, 0],
  } = options

  if (pixelRatio <= 0 || ![left, top, pixelRatio].every(Number.isFinite)) {
    throw new RangeError('Invalid canvas geometry')
  }

  const inverse = invertMatrix(matrix)

  return (point: Point): Point =>
    transformPoint(inverse, {
      x: (point.x - left) * pixelRatio,
      y: (point.y - top) * pixelRatio,
    })
}
