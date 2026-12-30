import { PHYSICS_DEFAULTS } from './constants.ts'
import type { DecayOptions, SpringOptions, MotionState } from './types.ts'

/**
 * Validate finite scalar arguments.
 * @param values - Coordinates or velocities.
 */
function assertFinite(...values: number[]) {
  if (!values.every(Number.isFinite)) {
    throw new RangeError('Expected finite values')
  }
}

/**
 * Validate strictly positive motion parameters.
 * @param values - Rates, distances or tolerances.
 */
function assertPositive(...values: number[]) {
  assertFinite(...values)

  if (values.some(value => value <= 0)) {
    throw new RangeError('Expected positive values')
  }
}

/**
 * Check the sampling clock.
 * @param time - Elapsed milliseconds since release.
 */
function assertElapsedTime(time: number) {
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

  return (time: number): MotionState => {
    assertElapsedTime(time)
    const isDone = time >= stopTime
    const exponent = -friction * Math.min(time, stopTime)

    return {
      value: from - (velocity * Math.expm1(exponent)) / friction,
      velocity: isDone ? 0 : velocity * Math.exp(exponent),
      isDone,
    }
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
