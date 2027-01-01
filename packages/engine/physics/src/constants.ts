import type {
  BounceOptions,
  SnapOptions,
  DecayOptions,
  InertiaOptions,
  SpringOptions,
  TransformMappingOptions,
} from './types.ts'

/**
 * Default rates use input units and milliseconds.
 */
export const PHYSICS_DEFAULTS = {
  /**
   * Flick threshold in units/ms and lookahead in ms.
   */
  snap: {
    /**
     * Minimum speed in units/ms.
     */
    threshold: 0.5,
    /**
     * Prediction interval in milliseconds.
     */
    projection: 100,
  },
  /**
   * Speed retention and stopping threshold in units/ms.
   */
  bounce: {
    /**
     * Retained fraction of incident speed.
     */
    restitution: 0.5,
    /**
     * Stop at or below this speed in units/ms.
     */
    restSpeed: 0.01,
  },
  /**
   * Preserve raw scale and rotation until the application requests snapping.
   */
  transform: {
    /**
     * Unit exponent for relative scale.
     */
    scaleSensitivity: 1,
    /**
     * Unit multiplier for cumulative rotation.
     */
    rotationSensitivity: 1,
    /**
     * No magnetic orientations by default.
     */
    snapAngles: [],
    /**
     * Maximum angular correction in degrees.
     */
    snapTolerance: 5,
  },
  /**
   * Exponential decay rate and stop speed.
   */
  decay: {
    friction: 0.005,
    restSpeed: 0.01,
  },
  /**
   * Allow travel across the finite coordinate range on unconstrained axes.
   */
  inertia: {
    /**
     * Lowest finite position in input units.
     */
    min: -Number.MAX_VALUE,
    /**
     * Highest finite position in input units.
     */
    max: Number.MAX_VALUE,
  },
  /**
   * Initial speed, angular frequency and convergence tolerances.
   */
  spring: {
    velocity: 0,
    frequency: 0.02,
    restSpeed: 0.01,
    restDistance: 0.1,
  },
} as const satisfies {
  snap: Required<SnapOptions>
  bounce: Required<Omit<BounceOptions, 'min' | 'max'>>
  transform: Required<Omit<TransformMappingOptions, 'origin'>>
  inertia: Required<Pick<InertiaOptions, 'min' | 'max'>>
  decay: Required<DecayOptions>
  spring: Required<SpringOptions>
}
