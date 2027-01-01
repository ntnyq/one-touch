import type { Rect } from '@one-touch/math'
import type { AXIS } from './constants.ts'

/**
 * Transform a value without mutating the input.
 */
export type Constraint<T> = (value: T) => T

/**
 * Coordinate allowed to move freely.
 */
export type Axis = (typeof AXIS)[keyof typeof AXIS]

/**
 * Dimensions in local units.
 */
export type Size = Pick<Rect, 'width' | 'height'>

/**
 * Independent dimension limits or a width-driven aspect ratio.
 */
export interface SizeOptions {
  /**
   * Inclusive minima.
   * @default Zero on both dimensions
   */
  minSize?: Partial<Size>
  /**
   * Inclusive maxima.
   * @default Unbounded on both dimensions
   */
  maxSize?: Partial<Size>
  /**
   * Positive width divided by height. Omit for independent limits.
   */
  aspectRatio?: number
}
