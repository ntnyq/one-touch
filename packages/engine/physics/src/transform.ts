import { PHYSICS_DEFAULTS } from './constants.ts'
import type { TransformMappingOptions } from './types.ts'

/**
 * Degrees in one full rotation.
 */
const FULL_TURN = 360

/**
 * Reject malformed mapping inputs before they reach the renderer.
 * @param point - Fixed origin or moving contact center.
 * @returns A detached point in input coordinates.
 */
function copyPoint(point: TransformMappingOptions['origin'] | null) {
  if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) {
    throw new RangeError('Invalid transform origin')
  }

  return {
    x: point.x,
    y: point.y,
  }
}

/**
 * Pick the nearest equivalent orientation without discarding completed turns.
 * @param rotation - Continuous rotation in degrees.
 * @param angles - Candidate angles in preference order.
 * @param tolerance - Inclusive snap radius in degrees.
 * @returns Continuous display rotation.
 */
function snapRotation(
  rotation: number,
  angles: readonly number[],
  tolerance: number,
) {
  let result = rotation
  let best = Infinity

  for (const angle of angles) {
    const candidate =
      angle + FULL_TURN * Math.round((rotation - angle) / FULL_TURN)
    const distance = Math.abs(candidate - rotation)

    if (distance <= tolerance && distance < best) {
      result = candidate
      best = distance
    }
  }

  return result
}

/**
 * Map cumulative transform data for display without changing recognizer events.
 * @param options - Sensitivity, optional snapping angles and fixed pivot.
 * @returns A pure mapper accepting a transform event or its scale, rotation and center.
 * @example
 * ```typescript
 * import { createTransformMapper } from 'one-touch/physics'
 * const map = createTransformMapper({scaleSensitivity:0.5,snapAngles:[0,90]})
 * map({scale:4,rotation:448,center:{x:10,y:20}}) // scale 2, rotation 450
 * ```
 */
export function createTransformMapper(options: TransformMappingOptions = {}) {
  const defaults = PHYSICS_DEFAULTS.transform
  const {
    scaleSensitivity = defaults.scaleSensitivity,
    rotationSensitivity = defaults.rotationSensitivity,
    snapAngles = defaults.snapAngles,
    snapTolerance = defaults.snapTolerance,
  } = options

  if (
    ![scaleSensitivity, rotationSensitivity, snapTolerance].every(
      value => Number.isFinite(value) && value >= 0,
    )
    || snapTolerance > FULL_TURN / 2
  ) {
    throw new RangeError('Invalid transform mapping options')
  }

  const angles = copySnapAngles(snapAngles)

  const fixed =
    options.origin === undefined ? undefined : copyPoint(options.origin)

  return (sample: {
    scale: number
    rotation: number
    center: NonNullable<TransformMappingOptions['origin']>
  }) => {
    const scale = sample.scale ** scaleSensitivity
    const rotation = sample.rotation * rotationSensitivity

    if (
      !Number.isFinite(sample.scale)
      || sample.scale < 0
      || !Number.isFinite(sample.rotation)
      || !Number.isFinite(scale)
      || !Number.isFinite(rotation)
    ) {
      throw new RangeError('Invalid transform sample')
    }

    return {
      scale,
      rotation: snapRotation(rotation, angles, snapTolerance),
      origin: copyPoint(fixed ?? sample.center),
    }
  }
}

/**
 * Copy snap targets and validate sparse arrays before mapping.
 * @param values - Angles supplied by the consumer.
 * @returns A private list for the mapper.
 */
function copySnapAngles(values: readonly number[]) {
  if (!Array.isArray(values)) {
    throw new RangeError('Expected an array of angles')
  }

  const angles = Array.from<number>(values)

  if (!angles.every(Number.isFinite)) {
    throw new RangeError('Expected finite snap angles')
  }

  return angles
}
