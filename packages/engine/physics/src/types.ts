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
