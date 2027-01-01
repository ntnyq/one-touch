import type {
  RangeOptions,
  JoystickOptions,
  SelectionOptions,
  AlignmentOptions,
  SortableOptions,
  EdgeScrollOptions,
  ResizeOptions,
  MoveOptions,
} from './types.ts'

/**
 * Built-in drop tests.
 */
export const OVERLAP = {
  /**
   * Test the pointer.
   */
  pointer: 'pointer',
  /**
   * Test the dragged center.
   */
  center: 'center',
  /**
   * Require positive area.
   */
  intersection: 'intersection',
} as const

/**
 * Defaults in local units and seconds.
 */
export const DEFAULTS = {
  /**
   * Activate immediately outside the center.
   */
  joystick: {
    /**
     * Inactive radius in local units.
     */
    deadZone: 0,
  } satisfies Pick<JoystickOptions, 'deadZone'>,
  /**
   * Continuous slider movement.
   */
  range: {
    /**
     * Zero enables continuous adjustment.
     */
    step: 0,
  } satisfies Pick<RangeOptions, 'step'>,
  /**
   * Default sortable behavior.
   */
  sortable: {
    /**
     * Use a vertical list.
     */
    horizontal: false,
  } satisfies Required<SortableOptions>,
  /**
   * Default alignment behavior.
   */
  alignment: {
    /**
     * Snap within five local units.
     */
    tolerance: 5,
  } satisfies Required<AlignmentOptions>,
  /**
   * Default selection behavior.
   */
  selection: {
    /**
     * Include partial overlaps.
     */
    contain: false,
  } satisfies Required<SelectionOptions>,
  /**
   * Edge distance, units per second and curve exponent.
   */
  scroll: {
    threshold: 60,
    maxSpeed: 800,
    acceleration: 2,
  } satisfies Required<EdgeScrollOptions>,
  /**
   * Disable position snapping on both axes by default.
   */
  move: {
    /**
     * Position increments in local units.
     */
    grid: {
      /**
       * Horizontal increment.
       */
      x: 0,
      /**
       * Vertical increment.
       */
      y: 0,
    },
  } satisfies MoveOptions,
  /**
   * Unconstrained extents and disabled grid.
   */
  resize: {
    minSize: {
      width: 0,
      height: 0,
    },
    maxSize: {
      width: Infinity,
      height: Infinity,
    },
    grid: {
      x: 0,
      y: 0,
    },
  } satisfies Partial<ResizeOptions>,
  /**
   * Higher priority targets win.
   */
  priority: 0,
} as const
