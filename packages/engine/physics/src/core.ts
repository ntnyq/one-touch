import { PHYSICS_DEFAULTS } from './constants.ts'
import type {
  TweenOptions,
  Spring2DOptions,
  MotionVector,
  DecayOptions,
  SpringOptions,
  MotionState,
} from './types.ts'

/**
 * Half-width in normalized progress for estimating the easing derivative.
 */
const DERIVATIVE_STEP = 1e-5

/**
 * Validate finite scalar arguments.
 * @param values - Coordinates or velocities.
 */
export function assertFinite(...values: number[]) {
  'worklet'

  if (!values.every(Number.isFinite)) {
    throw new RangeError('Expected finite values')
  }
}

/**
 * Validate strictly positive motion parameters.
 * @param values - Rates, distances or tolerances.
 */
export function assertPositive(...values: number[]) {
  'worklet'

  assertFinite(...values)

  if (values.some(value => value <= 0)) {
    throw new RangeError('Expected positive values')
  }
}

/**
 * Check the sampling clock.
 * @param time - Elapsed milliseconds since release.
 */
export function assertElapsedTime(time: number) {
  assertFinite(time)

  if (time < 0) {
    throw new RangeError('Expected nonnegative elapsed time')
  }
}

/**
 * Limit a position to an inclusive range.
 * @param value - Input position.
 * @param min - Lower bound.
 * @param max - Upper bound.
 * @returns The nearest in-range position.
 * @example
 * ```typescript
 * import { clamp } from 'one-touch/physics'
 * clamp(12, 0, 10) // 10
 * ```
 */
export function clamp(value: number, min: number, max: number) {
  'worklet'

  assertFinite(value, min, max)

  if (min > max) {
    throw new RangeError('Reversed bounds')
  }

  return Math.min(max, Math.max(min, value))
}

/**
 * Compress overscroll on either side of a range.
 * @param value - Input position.
 * @param min - Lower bound.
 * @param max - Upper bound.
 * @param extent - Positive asymptotic overscroll distance.
 * @returns Display position with resistance.
 * @example
 * ```typescript
 * import { rubberband } from 'one-touch/physics'
 * rubberband(120, 0, 100, 20) // 110
 * ```
 */
export function rubberband(
  value: number,
  min: number,
  max: number,
  extent: number,
) {
  'worklet'

  assertPositive(extent)
  const bound = clamp(value, min, max)
  const offset = value - bound

  return offset === 0
    ? value
    : bound + (Math.sign(offset) * extent) / (1 + extent / Math.abs(offset))
}

/**
 * Find the nearest target.
 * @param value - Input position.
 * @param points - Nonempty list of targets.
 * @returns The first closest target.
 * @example
 * ```typescript
 * import { snap } from 'one-touch/physics'
 * snap(7, [0, 10]) // 10
 * ```
 */
export function snap(value: number, points: readonly number[]) {
  'worklet'

  assertFinite(value)

  const first = points[0]

  if (first === undefined) {
    throw new RangeError('Missing snap targets')
  }

  return points.reduce((best, point) => {
    assertFinite(best, point)

    return Math.abs(point - value) < Math.abs(best - value) ? point : best
  }, first)
}

/**
 * Sample exponential inertia from release.
 * @param from - Release position.
 * @param velocity - Initial units per millisecond.
 * @param options - Positive friction and speed threshold.
 * @returns A function of elapsed milliseconds.
 * @example
 * ```typescript
 * import { createDecay } from 'one-touch/physics'
 * const state = createDecay(0, 1)(100) // state.value ≈ 78.69
 * ```
 */
export function createDecay(
  from: number,
  velocity: number,
  options: DecayOptions = {},
) {
  return resolveDecay(from, velocity, options).sample
}

/**
 * Solve the stopping time once for both prediction and sampling.
 * @param from - Release position.
 * @param velocity - Signed initial units per millisecond.
 * @param options - Decay rate and stopping speed.
 * @returns The free trajectory and its endpoint.
 */
export function resolveDecay(
  from: number,
  velocity: number,
  options: DecayOptions,
) {
  const {
    friction = PHYSICS_DEFAULTS.decay.friction,
    restSpeed = PHYSICS_DEFAULTS.decay.restSpeed,
  } = options

  assertFinite(from, velocity)
  assertPositive(friction, restSpeed)
  // Solve for the stopping instant so skipped frames cannot change the final position.
  const stopTime =
    Math.abs(velocity) <= restSpeed
      ? 0
      : Math.log(Math.abs(velocity) / restSpeed) / friction

  const sample = (time: number): MotionState => {
    assertElapsedTime(time)
    const isDone = time >= stopTime
    const exponent = -friction * Math.min(time, stopTime)

    return {
      value: from - (velocity * Math.expm1(exponent)) / friction,
      velocity: isDone ? 0 : velocity * Math.exp(exponent),
      isDone,
    }
  }

  return {
    sample,
    /**
     * Evaluate the endpoint only when a caller needs the projection.
     */
    get target() {
      return sample(stopTime).value
    },
  }
}

/**
 * Sample a critically damped return to a target.
 * @param from - Initial position.
 * @param to - Rest position.
 * @param options - Initial speed and convergence settings.
 * @returns A function of elapsed milliseconds.
 * @example
 * ```typescript
 * import { createSpring } from 'one-touch/physics'
 * const state = createSpring(110, 100)(1000) // state.value === 100
 * ```
 */
export function createSpring(
  from: number,
  to: number,
  options: SpringOptions = {},
) {
  const {
    frequency = PHYSICS_DEFAULTS.spring.frequency,
    velocity: initialVelocity = PHYSICS_DEFAULTS.spring.velocity,
    restDistance = PHYSICS_DEFAULTS.spring.restDistance,
    restSpeed = PHYSICS_DEFAULTS.spring.restSpeed,
  } = options

  assertFinite(from, to, initialVelocity)
  assertPositive(frequency, restDistance, restSpeed)
  const offset = from - to
  const slope = initialVelocity + frequency * offset

  return (time: number): MotionState => {
    assertElapsedTime(time)
    const factor = Math.exp(-frequency * time)
    // The critical solution is a linear polynomial times an exponential.
    const displacement = offset * factor + slope * (time * factor)
    const velocity = slope * factor - frequency * displacement
    // Mechanical energy decreases monotonically, including after crossing the target.
    const isDone =
      Math.hypot(displacement, velocity / frequency)
      <= Math.min(restDistance, restSpeed / frequency)

    return isDone
      ? {
          value: to,
          velocity: 0,
          isDone,
        }
      : {
          value: to + displacement,
          velocity,
          isDone,
        }
  }
}

/**
 * Sample a duration-based interpolation with optional easing.
 * @param from - Initial position.
 * @param to - Final position.
 * @param options - Duration and optional pure easing function.
 * @returns A sampler with velocity in units per millisecond.
 * @example
 * ```typescript
 * import { createTween } from 'one-touch/physics'
 * createTween(0, 10, { duration: 100 })(50).value // 5
 * ```
 */
export function createTween(from: number, to: number, options: TweenOptions) {
  const { duration, easing } = options

  assertFinite(from, to)
  assertElapsedTime(duration)
  const delta = to - from

  assertFinite(delta)

  function getFraction(progress: number) {
    if (progress === 0 || progress === 1 || !easing) {
      return progress
    }

    const fraction = easing(progress)

    assertFinite(fraction)

    return fraction
  }

  return (time: number): MotionState => {
    assertElapsedTime(time)

    if (time >= duration) {
      return {
        value: to,
        velocity: 0,
        isDone: true,
      }
    }

    const progress = time / duration
    let slope = 1

    if (easing) {
      // Use a one-sided difference near either endpoint to stay inside the curve domain.
      const left = Math.max(0, progress - DERIVATIVE_STEP)
      const right = Math.min(1, progress + DERIVATIVE_STEP)

      slope = (getFraction(right) - getFraction(left)) / (right - left)
    }

    const value = from + delta * getFraction(progress)
    const velocity = (delta * slope) / duration

    assertFinite(value, velocity)

    return {
      value,
      velocity,
      isDone: false,
    }
  }
}

/**
 * Sample two critically damped springs on a shared clock.
 * @param from - Starting coordinates.
 * @param to - Target coordinates.
 * @param options - Per-axis initial velocity and shared tolerances.
 * @returns Vector position and velocity with completion after both axes settle.
 * @example
 * ```typescript
 * import { createSpring2D } from 'one-touch/physics'
 * createSpring2D({ x: 0, y: 1 }, { x: 4, y: 8 })(2000).value // { x: 4, y: 8 }
 * ```
 */
export function createSpring2D(
  from: MotionVector,
  to: MotionVector,
  options: Spring2DOptions = {},
) {
  const { velocity, ...settings } = options
  const x = createSpring(from.x, to.x, {
    ...settings,
    velocity: velocity?.x ?? PHYSICS_DEFAULTS.spring.velocity,
  })
  const y = createSpring(from.y, to.y, {
    ...settings,
    velocity: velocity?.y ?? PHYSICS_DEFAULTS.spring.velocity,
  })

  return (time: number) => {
    const horizontal = x(time)
    const vertical = y(time)

    return {
      value: {
        x: horizontal.value,
        y: vertical.value,
      },
      velocity: {
        x: horizontal.velocity,
        y: vertical.velocity,
      },
      isDone: horizontal.isDone && vertical.isDone,
    }
  }
}
