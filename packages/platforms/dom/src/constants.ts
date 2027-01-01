/**
 * Native pointer categories used by the DOM input filters.
 */
export const POINTER_TYPE = {
  /**
   * Mouse input subject to button filtering.
   */
  mouse: 'mouse',
  /**
   * Stylus input with pressure and tilt.
   */
  pen: 'pen',
  /**
   * Direct contact with a touch surface.
   */
  touch: 'touch',
} as const

/**
 * Axes used to route scrolling.
 */
export const SCROLL_AXIS = {
  /**
   * Horizontal displacement.
   */
  x: 'x',
  /**
   * Vertical displacement.
   */
  y: 'y',
} as const

/**
 * Writable DOM scroll offsets for each axis.
 */
export const SCROLL_PROPERTY = {
  /**
   * Horizontal offset in CSS pixels.
   */
  x: 'scrollLeft',
  /**
   * Vertical offset in CSS pixels.
   */
  y: 'scrollTop',
} as const
