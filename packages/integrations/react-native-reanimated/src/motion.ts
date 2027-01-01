import { clamp, rubberband, snap } from '@one-touch/physics'
import { MOTION_DEFAULTS } from './constants.ts'
import type { NativeAnimationRuntime, NativeMotion } from './types.ts'

/**
 * Worklets capture standalone animation functions without the host object.
 * Keep the public method signatures compatible with native shared value types.
 */
type MotionRuntime = {
  [Key in keyof NativeAnimationRuntime]: (
    ...args: Parameters<NativeAnimationRuntime[Key]>
  ) => ReturnType<NativeAnimationRuntime[Key]>
}

/**
 * Snapshot fixed limits before registering any native callback.
 * @param motion - Shared value and release settings.
 * @param scale - Whether relative samples multiply the origin.
 * @returns Immutable scalar settings and a detached list of targets.
 */
function resolveMotion(motion: NativeMotion, scale: boolean) {
  const {
    min,
    max,
    position,
    overscroll = MOTION_DEFAULTS.overscroll,
    decay = MOTION_DEFAULTS.decay,
    snapPoints = [],
  } = motion

  if (
    ![min, max, overscroll].every(Number.isFinite)
    || max < min
    || overscroll < 0
    || (scale && overscroll >= min)
    || !snapPoints.every(point => point >= min && point <= max)
  ) {
    throw new RangeError('Invalid native motion limits or snap points')
  }

  return {
    min,
    max,
    position,
    overscroll,
    decay,
    points: [...snapPoints],
  }
}

/**
 * Select a single animation from the final native sample.
 * @param runtime - Native animation functions.
 * @param limits - Validated bounds and detached targets.
 * @returns A worklet accepting position and velocity in shared value units.
 */
function createRelease(
  runtime: MotionRuntime,
  limits: ReturnType<typeof resolveMotion>,
) {
  const { min, max, position, overscroll, decay, points } = limits
  const { withSpring, withDecay } = runtime

  return (raw: number, velocity: number) => {
    'worklet'
    const value = clamp(raw, min, max)
    const target = points.length ? snap(value, points) : value

    position.value =
      overscroll > 0 ? rubberband(raw, min, max, overscroll) : value

    if (target !== position.value) {
      position.value = withSpring(target, {
        velocity,
        overshootClamping: true,
      })
    } else if (decay && !points.length && raw === value && velocity !== 0) {
      position.value = withDecay({
        velocity,
        clamp: [min, max],
      })
    }
  }
}

/**
 * Keep the gesture origin on the UI runtime and capture only individual native functions.
 * @param runtime - Host animation primitives.
 * @param motion - Per-axis constraints.
 * @param scale - Multiply the starting scale instead of adding a translation.
 * @returns Worklet callbacks shared by pan, pinch and rotation.
 */
export function createMotion(
  runtime: MotionRuntime,
  motion: NativeMotion,
  scale = false,
) {
  const limits = resolveMotion(motion, scale)
  const { min, max, position, overscroll } = limits
  const { cancelAnimation } = runtime
  const release = createRelease(runtime, limits)
  // A native recognizer can fail before activation. NaN distinguishes that case from a zero origin.
  const origin = runtime.makeMutable(Number.NaN)

  /**
   * Interrupt at the current animated position only after native activation.
   */
  function start() {
    'worklet'
    cancelAnimation(position)
    origin.value = position.value
  }

  /**
   * Apply cumulative movement from the frozen activation position.
   */
  function update(delta: number) {
    'worklet'
    const initial = origin.value
    const raw = scale ? initial * delta : initial + delta

    if (!Number.isFinite(raw)) {
      return
    }

    position.value =
      overscroll > 0
        ? rubberband(raw, min, max, overscroll)
        : clamp(raw, min, max)
  }

  /**
   * Consume one activation, including the final native sample and velocity.
   */
  function finish(delta: number, speed: number, success: boolean) {
    'worklet'
    const initial = origin.value

    if (!Number.isFinite(initial)) {
      return
    }

    origin.value = Number.NaN
    const raw = scale ? initial * delta : initial + delta

    if (!success || !Number.isFinite(raw)) {
      position.value = clamp(initial, min, max)

      return
    }

    const velocity = scale ? initial * speed : speed

    release(raw, Number.isFinite(velocity) ? velocity : 0)
  }

  if (
    ![start, update, finish, release].every(fn => runtime.isWorkletFunction(fn))
  ) {
    throw new Error(
      'Compile @one-touch/react-native-reanimated with react-native-worklets/plugin',
    )
  }

  return {
    start,
    update,
    finish,
  }
}
