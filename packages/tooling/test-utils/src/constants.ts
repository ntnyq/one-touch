import type { DragOptions, TapOptions } from './types.ts'

/**
 * Default single contact in pixels and tap duration in milliseconds.
 */
export const TAP_DEFAULTS = {
  id: 1,
  x: 0,
  y: 0,
  duration: 10,
} as const satisfies TapOptions

/**
 * Drag duration in milliseconds and number of linear segments.
 */
export const DRAG_DEFAULTS = {
  duration: 200,
  steps: 10,
} as const satisfies Pick<DragOptions, 'duration' | 'steps'>
