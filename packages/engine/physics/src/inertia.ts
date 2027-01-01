import { PHYSICS_DEFAULTS } from './constants.ts'
import { clamp, resolveDecay, createSpring, snap } from './core.ts'
import type { InertiaOptions, DecayOptions } from './types.ts'

/**
 * Predict the exact resting position of free decay.
 * @param from - Release position.
 * @param velocity - Signed units per millisecond.
 * @param options - Decay rate and stop speed.
 * @returns Position at the stopping threshold.
 * @example
 * ```typescript
 * import { getDecayTarget } from 'one-touch/physics'
 * getDecayTarget(0,1) // 198
 * ```
 */
export function getDecayTarget(
  from: number,
  velocity: number,
  options: DecayOptions = {},
) {
  return resolveDecay(from, velocity, options).target
}

/**
 * Coast freely or spring to a boundary or snap target.
 * @param from - Release position.
 * @param velocity - Signed units per millisecond.
 * @param options - Decay settings, independent bounds and snap targets.
 * @returns A sampler accepting elapsed milliseconds since release.
 * @example
 * ```typescript
 * import { createInertia } from 'one-touch/physics'
 * const sample=createInertia(120,1.2,{min:0,max:600,snapPoints:[0,200,400,600]})
 * sample(2000).value // 400
 * ```
 */
export function createInertia(
  from: number,
  velocity: number,
  options: InertiaOptions = {},
) {
  const {
    min = PHYSICS_DEFAULTS.inertia.min,
    max = PHYSICS_DEFAULTS.inertia.max,
    snapPoints,
  } = options
  const edge = clamp(from, min, max)
  const { sample: decay, target: end } = resolveDecay(from, velocity, options)
  const target = clamp(snapPoints ? snap(end, snapPoints) : end, min, max)

  // An overscrolled release always returns to the crossed edge.
  if (edge !== from) {
    return createSpring(from, edge)
  }

  if (!snapPoints && target === end) {
    return decay
  }

  // Cap the initial spring speed to avoid overshooting the destination.
  const speed = Math.abs(target - from) * PHYSICS_DEFAULTS.spring.frequency

  return createSpring(from, target, {
    velocity: clamp(velocity, -speed, speed),
  })
}
