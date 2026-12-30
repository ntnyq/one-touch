import type { DecayOptions, SpringOptions } from './types.ts'

/**
 * Default rates use input units and milliseconds.
 */
export const PHYSICS_DEFAULTS = {
  /**
   * Exponential decay rate and stop speed.
   */
  decay: {
    friction: 0.005,
    restSpeed: 0.01,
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
  decay: Required<DecayOptions>
  spring: Required<SpringOptions>
}
