/**
 * Numeric subset of a Reanimated shared value, read and written only inside worklets.
 */
export interface NativeSharedValue {
  /**
   * Current position, scale or angle in radians.
   */
  value: number
}

/**
 * One independent animated property. Positions and velocities use native units.
 */
export interface NativeMotion {
  /**
   * Shared value owned by the mounted view.
   */
  position: NativeSharedValue
  /**
   * Finite lower bound, strictly positive for pinch.
   */
  min: number
  /**
   * Finite upper bound.
   */
  max: number
  /**
   * Resistance extent past either boundary. Zero clamps immediately.
   * @default 0
   */
  overscroll?: number
  /**
   * Spring to the nearest listed value on release, taking precedence over decay.
   * @default []
   */
  snapPoints?: readonly number[]
  /**
   * Continue within the bounds using native velocity in units per second.
   * @default false
   */
  decay?: boolean
}

/**
 * Horizontal and vertical motion policies. Omit an axis to leave it untouched.
 */
export interface NativePanOptions {
  /**
   * Horizontal displacement in layout points.
   */
  x?: NativeMotion
  /**
   * Vertical displacement in layout points.
   */
  y?: NativeMotion
}

/**
 * Native pan payload used by the UI worklet.
 */
export interface PanSample {
  /**
   * Cumulative translation in points.
   */
  translationX: number
  /**
   * Cumulative translation in points.
   */
  translationY: number
  /**
   * Horizontal velocity in points per second.
   */
  velocityX: number
  /**
   * Vertical velocity in points per second.
   */
  velocityY: number
}

/**
 * Relative scale and scale units per second.
 */
export type PinchSample = { scale: number; velocity: number }

/**
 * Relative rotation and radians per second.
 */
export type RotationSample = { rotation: number; velocity: number }

/**
 * Structural Gesture Handler builder. The adapter preserves the host's concrete type.
 */
export interface NativeBuilder<Event> {
  /**
   * Select the worklet runtime.
   * @param enabled - Pass false to run gesture callbacks on the UI runtime.
   */
  runOnJS(enabled: boolean): unknown
  /**
   * Start only after native activation.
   * @param callback - Worklet that captures the initial shared values.
   */
  onStart(callback: () => void): unknown
  /**
   * Apply cumulative native movement.
   * @param callback - Worklet receiving the latest native gesture sample.
   */
  onUpdate(callback: (event: Event) => void): unknown
  /**
   * Settle the final event or roll back a cancelled gesture.
   * @param callback - Worklet receiving the final sample and a success flag.
   */
  onFinalize(callback: (event: Event, success: boolean) => void): unknown
}

/**
 * Host functions supplied from Reanimated and Worklets, without importing native modules on other platforms.
 */
export interface NativeAnimationRuntime {
  /**
   * Allocate UI-visible state for one gesture origin.
   * @param initial - Starting value before the first activation.
   * @returns A mutable value shared with the UI runtime.
   */
  makeMutable(initial: number): NativeSharedValue
  /**
   * Stop an in-flight animation before sampling the next origin.
   * @param position - Shared value whose animation should stop.
   */
  cancelAnimation(position: NativeSharedValue): void
  /**
   * Start a native spring constrained to the target side.
   * @param target - Selected snap point or clamped position.
   * @param options - Release velocity in units per second and overshoot prevention.
   * @returns A spring animation for assignment to the shared value.
   */
  withSpring(
    target: number,
    options: { velocity: number; overshootClamping: true },
  ): number
  /**
   * Start a native decay in layout units per second.
   * @param options - Release velocity in units per second and inclusive position limits.
   * @returns A decay animation for assignment to the shared value.
   */
  withDecay(options: { velocity: number; clamp: [number, number] }): number
  /**
   * Fail fast when the host skipped Worklets compilation.
   * @param value - Callback to inspect before gesture registration.
   * @returns Whether the callback was compiled as a worklet.
   */
  isWorkletFunction(value: unknown): boolean
}
