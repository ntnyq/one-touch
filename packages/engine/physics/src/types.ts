/**
 * Scalar motion at a sampled time.
 */
export interface MotionState {
  /**
   * Position in input units.
   */
  readonly value: number
  /**
   * Speed with sign, in units per millisecond.
   */
  readonly velocity: number
  /**
   * Whether the application can stop sampling.
   */
  readonly isDone: boolean
}

/**
 * Exponential velocity decay.
 */
export interface DecayOptions {
  /**
   * Decay rate per millisecond.
   * @default 0.005
   */
  readonly friction?: number
  /**
   * Positive stopping speed in units per millisecond.
   * @default 0.01
   */
  readonly restSpeed?: number
}

/**
 * Critically damped spring.
 */
export interface SpringOptions {
  /**
   * Initial velocity in units per millisecond.
   * @default 0
   */
  readonly velocity?: number
  /**
   * Angular frequency in radians per millisecond.
   * @default 0.02
   */
  readonly frequency?: number
  /**
   * Positive speed tolerance in units per millisecond.
   * @default 0.01
   */
  readonly restSpeed?: number
  /**
   * Positive distance tolerance in input units.
   * @default 0.1
   */
  readonly restDistance?: number
}

/**
 * Display policy for cumulative transform samples. Angles use degrees.
 */
export interface TransformMappingOptions {
  /**
   * Exponent applied to the relative zoom factor. Zero fixes it at one.
   * @default 1
   */
  readonly scaleSensitivity?: number
  /**
   * Nonnegative multiplier applied before angular snapping.
   * @default 1
   */
  readonly rotationSensitivity?: number
  /**
   * Candidate orientations, repeated every turn. The first wins ties.
   * @default []
   */
  readonly snapAngles?: readonly number[]
  /**
   * Inclusive distance in degrees to the nearest orientation.
   * @default 5
   */
  readonly snapTolerance?: number
  /**
   * Fixed focal point in input coordinates. Omit to follow the contact center.
   */
  readonly origin?: { readonly x: number; readonly y: number }
}
/**
 * Release constraints in the same units as the decay position.
 */
export interface InertiaOptions extends DecayOptions {
  /**
   * Inclusive lower bound. Omit for unrestricted travel below.
   */
  readonly min?: number
  /**
   * Inclusive upper bound. Omit for unrestricted travel above.
   */
  readonly max?: number
  /**
   * Nonempty targets in tie-breaking order, selected before clamping.
   */
  readonly snapPoints?: readonly number[]
}

/**
 * Time-based scalar interpolation.
 */
export interface TweenOptions {
  /**
   * Finite duration in milliseconds. Zero completes immediately.
   */
  readonly duration: number
  /**
   * Map normalized progress to a finite fraction, preserving zero and one.
   * @default Linear interpolation
   */
  readonly easing?: (progress: number) => number
}

/**
 * Position or velocity in two dimensions.
 */
export interface MotionVector {
  /**
   * Horizontal component.
   */
  readonly x: number
  /**
   * Vertical component.
   */
  readonly y: number
}

/**
 * Shared spring settings with independent initial speeds.
 */
export interface Spring2DOptions extends Omit<SpringOptions, 'velocity'> {
  /**
   * Initial velocities in units per millisecond.
   * @default Zero on both axes
   */
  readonly velocity?: MotionVector
}

/**
 * Collision limits and retained speed per impact.
 */
export interface BounceOptions {
  /**
   * Lower wall in local units.
   */
  readonly min: number
  /**
   * Upper wall in local units.
   */
  readonly max: number
  /**
   * Speed fraction retained at each impact, from zero to one.
   * @default 0.5
   */
  readonly restitution?: number
  /**
   * Stop at a wall when outgoing speed reaches this many units/ms.
   * @default 0.01
   */
  readonly restSpeed?: number
}

/**
 * Directional release policy.
 */
export interface SnapOptions {
  /**
   * Speed in units/ms at which a flick advances at least one target when possible.
   * @default 0.5
   */
  readonly threshold?: number
  /**
   * Linear prediction interval in milliseconds for flicks.
   * @default 100
   */
  readonly projection?: number
}
