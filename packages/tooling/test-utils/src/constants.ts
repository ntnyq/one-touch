import type { DragOptions, TapOptions } from './types.ts'

/**
 * Pointer events carry one changed contact per dispatch.
 */
export const POINTER_EVENTS = {
  /**
   * Press each new contact.
   */
  start: 'pointerdown',
  /**
   * Report updated coordinates for each changed contact.
   */
  move: 'pointermove',
  /**
   * Release each lifted contact normally.
   */
  end: 'pointerup',
  /**
   * Interrupt each affected contact without a normal release.
   */
  cancel: 'pointercancel',
} as const

/**
 * Normalized pressure for an active simulated contact when the caller omits pressure.
 */
export const DEFAULT_PRESSURE = 0.5

/**
 * Default single contact in pixels and tap duration in milliseconds.
 */
export const TAP_DEFAULTS = {
  /**
   * Identifier reused for single-contact gestures.
   */
  id: 1,
  /**
   * Horizontal tap coordinate in pixels.
   */
  x: 0,
  /**
   * Vertical tap coordinate in pixels.
   */
  y: 0,
  /**
   * Milliseconds between press and release.
   */
  duration: 10,
} as const satisfies TapOptions

/**
 * Drag duration in milliseconds and number of linear segments.
 */
export const DRAG_DEFAULTS = {
  /**
   * Total milliseconds across all drag segments.
   */
  duration: 200,
  /**
   * Number of move frames before release.
   */
  steps: 10,
} as const satisfies Pick<DragOptions, 'duration' | 'steps'>
