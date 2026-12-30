/**
 * A position in a shared two-dimensional coordinate system.
 */
export interface Point {
  /**
   * Horizontal coordinate increasing to the right.
   */
  readonly x: number
  /**
   * Vertical coordinate increasing downwards.
   */
  readonly y: number
}

/**
 * Canvas and CSS affine coefficients in [a, b, c, d, e, f] order.
 */
export type Matrix = readonly [number, number, number, number, number, number]
