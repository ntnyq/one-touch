import type { Point } from '@one-touch/math'
import type { Size } from './types.ts'

/**
 * Free coordinate for axis constraints.
 */
export const AXIS = {
  /**
   * Horizontal motion.
   */
  x: 'x',
  /**
   * Vertical motion.
   */
  y: 'y',
} as const

/**
 * Fixed defaults in local coordinates.
 */
export const DEFAULTS = {
  /**
   * Center of projection for direction constraints.
   */
  origin: {
    x: 0,
    y: 0,
  } satisfies Point,
  /**
   * Zero spacing leaves each coordinate unchanged.
   */
  grid: {
    x: 0,
    y: 0,
  } satisfies Point,
  /**
   * No minimum extent.
   */
  minSize: {
    width: 0,
    height: 0,
  } satisfies Size,
  /**
   * No upper bound.
   */
  maxSize: {
    width: Infinity,
    height: Infinity,
  } satisfies Size,
} as const
