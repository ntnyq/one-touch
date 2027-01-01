/**
 * Runtime contract shared by plugin definitions and managers.
 */
export const PLUGIN_PROTOCOL = 1 as const

/**
 * Prefix for callback options generated from plugin event names.
 */
export const CALLBACK_PREFIX = 'on'

/**
 * Contact counts supported by built-in transform tracking.
 */
export const POINTER_COUNT = {
  /**
   * One contact for translation.
   */
  single: 1,
  /**
   * Two contacts for translation, scale and rotation.
   */
  pair: 2,
} as const

/**
 * Edges in application coordinates.
 */
export const EDGE = {
  /**
   * Left boundary.
   */
  left: 'left',
  /**
   * Right boundary.
   */
  right: 'right',
  /**
   * Top boundary.
   */
  top: 'top',
  /**
   * Bottom boundary.
   */
  bottom: 'bottom',
} as const

/**
 * Pan axis selection.
 */
export const AXIS = {
  /**
   * Use the dominant displacement.
   */
  auto: 'auto',
  /**
   * Horizontal axis.
   */
  x: 'x',
  /**
   * Vertical axis.
   */
  y: 'y',
} as const

/**
 * Motion direction in screen coordinates.
 */
export const DIRECTION = {
  /**
   * No displacement.
   */
  none: 'none',
  /**
   * Negative x.
   */
  left: 'left',
  /**
   * Positive x.
   */
  right: 'right',
  /**
   * Negative y.
   */
  up: 'up',
  /**
   * Positive y.
   */
  down: 'down',
} as const

/**
 * Velocity estimate used to qualify a swipe.
 */
export const VELOCITY_MODE = {
  /**
   * Displacement divided by the full session duration.
   */
  average: 'average',
  /**
   * Smoothed speed at the last sample.
   */
  release: 'release',
} as const
