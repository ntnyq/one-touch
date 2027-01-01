/**
 * Distance defaults in the input coordinate system.
 */
export const DEFAULTS = {
  /**
   * Endpoint comparison for closed strokes.
   */
  closure: {
    /**
     * Require coincident endpoints by default.
     */
    tolerance: 0,
  },
} satisfies Record<'closure', { tolerance: number }>
