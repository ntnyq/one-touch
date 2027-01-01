import { PHYSICS_DEFAULTS } from './constants.ts'
import {
  assertElapsedTime,
  assertFinite,
  assertPositive,
  clamp,
  snap,
} from './core.ts'
import type { BounceOptions, SnapOptions, MotionState } from './types.ts'

/**
 * Allow a few floating-point rounding units when inverting collision times.
 */
const CONTACT_EPSILON = 8 * Number.EPSILON

/**
 * Choose a target by speed, direction and projected distance.
 * @param points - Nonempty finite targets in tie-breaking order.
 * @param options - Flick threshold and prediction time.
 * @returns A selector taking position and signed units/ms.
 * @example
 * ```typescript
 * import { createSnap } from 'one-touch/physics'
 * createSnap([0,100,200])(10,0.5) // 100
 * ```
 */
export function createSnap(
  points: readonly number[],
  options: SnapOptions = {},
) {
  const {
    threshold = PHYSICS_DEFAULTS.snap.threshold,
    projection = PHYSICS_DEFAULTS.snap.projection,
  } = options
  const targets = [...points]

  if (
    !targets.length
    || !targets.every(Number.isFinite)
    || !(threshold >= 0)
    || projection < 0
    || !Number.isFinite(projection)
  ) {
    throw new RangeError('Invalid snap options')
  }

  return (position: number, velocity: number) => {
    assertFinite(position, velocity)

    if (!velocity || Math.abs(velocity) < threshold) {
      return snap(position, targets)
    }

    const ahead = targets.filter(target =>
      velocity > 0 ? target > position : target < position,
    )

    return ahead.length
      ? snap(position + velocity * projection, ahead)
      : snap(position, targets)
  }
}

/**
 * Apply a constant opposing acceleration until rest.
 * @param from - Release position.
 * @param velocity - Signed units/ms.
 * @param deceleration - Positive units/ms².
 * @returns A sampler of milliseconds since release.
 * @example
 * ```typescript
 * import { createFriction } from 'one-touch/physics'
 * createFriction(0,2,0.01)(200).value // 200
 * ```
 */
export function createFriction(
  from: number,
  velocity: number,
  deceleration: number,
) {
  assertFinite(from, velocity)
  assertPositive(deceleration)
  const duration = Math.abs(velocity) / deceleration

  return (time: number): MotionState => {
    assertElapsedTime(time)
    const t = Math.min(time, duration)
    const speed =
      time >= duration ? 0 : velocity - Math.sign(velocity) * deceleration * t

    return {
      value: from + ((velocity + speed) * t) / 2,
      velocity: speed,
      isDone: time >= duration,
    }
  }
}

/**
 * Smooth a changing target with exponential response.
 * @param from - Initial position.
 * @param halfLife - Positive milliseconds to halve the gap.
 * @returns A stateful step accepting target and milliseconds since the previous step.
 * @example
 * ```typescript
 * import { createFollow } from 'one-touch/physics'
 * createFollow(0,50)(10,50) // 5
 * ```
 */
export function createFollow(from: number, halfLife: number) {
  assertFinite(from)
  assertPositive(halfLife)
  let position = from

  return (target: number, deltaMs: number) => {
    assertFinite(target)
    assertElapsedTime(deltaMs)
    position +=
      (target - position) * -Math.expm1((-Math.LN2 * deltaMs) / halfLife)

    return position
  }
}

/**
 * Reflect one-dimensional motion at two walls.
 * @param from - Initial position inside the interval.
 * @param velocity - Signed units/ms.
 * @param options - Distinct walls and collision response.
 * @returns A sampler of elapsed milliseconds, including post-impact velocity at contact.
 * @example
 * ```typescript
 * import { createBounce } from 'one-touch/physics'
 * createBounce(0,1,{min:0,max:10})(10).velocity // -0.5
 * ```
 */
export function createBounce(
  from: number,
  velocity: number,
  options: BounceOptions,
) {
  const { min, max, restitution, restSpeed } = resolveBounce(
    from,
    velocity,
    options,
  )
  const speed = Math.abs(velocity)
  const first = velocity > 0 ? max : min
  const opposite = velocity > 0 ? min : max
  const impact = speed ? Math.abs(first - from) / speed : Infinity
  const width = max - min

  return (time: number): MotionState => {
    assertElapsedTime(time)

    if (time < impact) {
      return {
        value: from + velocity * time,
        velocity,
        isDone: !speed,
      }
    }

    const elapsed = time - impact
    const initial = speed * restitution

    if (initial <= restSpeed) {
      return {
        value: first,
        velocity: 0,
        isDone: true,
      }
    }

    const { count, limit, distance } = resolveTrips(
      (elapsed * initial) / width,
      speed,
      restSpeed,
      restitution,
    )
    const wall = count % 2 ? opposite : first
    const outgoing =
      (count % 2 ? 1 : -1)
      * Math.sign(velocity)
      * speed
      * restitution ** (count + 1)

    if (count >= limit) {
      return {
        value: wall,
        velocity: 0,
        isDone: true,
      }
    }

    return {
      value: clamp(wall + outgoing * ((distance * width) / initial), min, max),
      velocity: outgoing,
      isDone: false,
    }
  }
}

/**
 * Locate a sample in the sequence of wall crossings after the first impact.
 * @param trips - Time measured in first crossing durations.
 * @param speed - Release speed in units/ms.
 * @param restSpeed - Terminal speed in units/ms.
 * @param restitution - Positive retained fraction.
 * @returns Completed crossings, stopping count and fractional time since contact.
 */
function resolveTrips(
  trips: number,
  speed: number,
  restSpeed: number,
  restitution: number,
) {
  // Successive crossing times form a geometric series. Invert it to skip whole trips.
  const ratio = (1 - restitution) / restitution
  const logRatio = Math.log1p(ratio)

  const limit = getStoppingTrip(speed, restSpeed, restitution, logRatio)
  let count = ratio
    ? Math.floor(Math.log1p(trips * ratio) / logRatio)
    : Math.floor(trips)
  const arrival = (n: number) => (ratio ? Math.expm1(n * logRatio) / ratio : n)
  // Correct rounding at exact contacts before choosing the outgoing direction.
  const boundary = trips * (1 + CONTACT_EPSILON)

  if (arrival(count + 1) <= boundary) {
    count++
  } else if (arrival(count) > boundary) {
    count--
  }

  count = Math.min(count, limit)

  return {
    count,
    limit,
    distance: Math.max(0, trips - arrival(count)),
  }
}

/**
 * Validate fixed walls and coefficients before sampling.
 * @param from - Release coordinate.
 * @param velocity - Signed release speed.
 * @param options - Bounds and impact settings.
 * @returns Validated collision parameters.
 */
function resolveBounce(from: number, velocity: number, options: BounceOptions) {
  const {
    min,
    max,
    restitution = PHYSICS_DEFAULTS.bounce.restitution,
    restSpeed = PHYSICS_DEFAULTS.bounce.restSpeed,
  } = options

  assertFinite(velocity)
  assertPositive(restSpeed, max - min)

  if (
    clamp(from, min, max) !== from
    || clamp(restitution, 0, 1) !== restitution
  ) {
    throw new RangeError('Invalid bounce options')
  }

  return {
    min,
    max,
    restitution,
    restSpeed,
  }
}

/**
 * Count full wall crossings before the outgoing speed reaches the threshold.
 * @param speed - Release speed in units/ms.
 * @param restSpeed - Inclusive terminal speed in units/ms.
 * @param restitution - Retained fraction at each collision.
 * @param logRatio - Logarithm of the ratio of consecutive crossing times.
 * @returns Zero-based index of the final impact or infinity for elastic motion.
 */
function getStoppingTrip(
  speed: number,
  restSpeed: number,
  restitution: number,
  logRatio: number,
) {
  if (!logRatio) {
    return Infinity
  }

  // Check the neighboring power directly because the logarithm may round past an exact threshold.
  const impacts = Math.floor((Math.log(speed) - Math.log(restSpeed)) / logRatio)

  return speed * restitution ** impacts <= restSpeed ? impacts - 1 : impacts
}
