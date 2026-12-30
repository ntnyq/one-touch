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
    left?: number
    top?: number
    pixelRatio?: number
    matrix?: Matrix
  } = {},
) {
  const {
    left = 0,
    top = 0,
    pixelRatio = 1,
    matrix = [1, 0, 0, 1, 0, 0],
  } = options
  const [a, b, c, d, e, f] = matrix
  const det = a * d - b * c

  if (
    pixelRatio <= 0
    || !det
    || ![left, top, pixelRatio, det, e, f].every(Number.isFinite)
  ) {
    throw new RangeError('Invalid canvas geometry')
  }

  return (point: Point): Point => {
    // Undo viewport placement and backing-store scaling before inverting the scene.
    const x = (point.x - left) * pixelRatio - e
    const y = (point.y - top) * pixelRatio - f

    return {
      x: (d * x - c * y) / det,
      y: (a * y - b * x) / det,
    }
  }
}
