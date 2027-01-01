/**
 * Release policy shared by one-step tracks.
 */
export const TRACK_DEFAULTS = {
  /**
   * Fraction of a step needed for a slow drag.
   */
  distance: 1 / 3,
  /**
   * Minimum aligned release speed in pixels per millisecond.
   */
  speed: 0.5,
} as const satisfies Record<'distance' | 'speed', number>

/**
 * Split proportions and crop handle hit area in image units.
 */
export const EDIT_DEFAULTS = {
  /**
   * Fractions of the available pane span.
   */
  split: {
    /**
     * Initial leading share.
     */
    ratio: 0.5,
    /**
     * Smallest leading share.
     */
    min: 0,
    /**
     * Largest leading share.
     */
    max: 1,
    /**
     * Snap radius as a fraction of the usable span.
     */
    snapDistance: 0.03,
  } satisfies Record<'ratio' | 'min' | 'max' | 'snapDistance', number>,
  /**
   * Source pixels used by the selection and its edge handles.
   */
  crop: {
    /**
     * Maximum inward hit distance in source pixels.
     */
    handleSize: 12,
    /**
     * Smallest selection dimension in source pixels.
     */
    minSize: 1,
  } satisfies Record<'handleSize' | 'minSize', number>,
} as const
