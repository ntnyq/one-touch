import { getAngle, getAngleDelta } from '@one-touch/math'
import type { Point } from '@one-touch/math'
import { createTransformMapper } from '@one-touch/physics'
import type { RotateOptions } from './types.ts'

/**
 * Accumulate shortest turns around a fixed pivot in screen coordinates.
 * @param options - Center and optional display snapping.
 * @returns Pass successive points and the prior rawRotation (initially zero). A point at the pivot contributes no turn.
 * @example
 * ```typescript
 * import { createRotate } from 'one-touch/interactions'
 * const rotate=createRotate({center:{x:0,y:0}})
 * rotate({x:1,y:0},{x:0,y:1}).rotation // 90
 * ```
 */
export function createRotate(options: RotateOptions) {
  const center = {
    ...options.center,
  }
  const map = createTransformMapper({
    origin: center,
    ...(options.snapAngles && {
      snapAngles: options.snapAngles,
    }),
    ...(options.snapTolerance !== undefined && {
      snapTolerance: options.snapTolerance,
    }),
  })

  return (previous: Point, current: Point, rawRotation = 0) => {
    if (
      ![previous.x, previous.y, current.x, current.y].every(Number.isFinite)
    ) {
      throw new RangeError('Invalid pointer position')
    }

    // The direction at the pivot is undefined. Resume on the next valid pair.
    const atPivot =
      (previous.x === center.x && previous.y === center.y)
      || (current.x === center.x && current.y === center.y)
    const deltaRotation = atPivot
      ? 0
      : getAngleDelta(getAngle(center, previous), getAngle(center, current))
    const next = rawRotation + deltaRotation
    const { rotation } = map({
      scale: 1,
      rotation: next,
      center,
    })

    return {
      deltaRotation,
      rawRotation: next,
      rotation,
    }
  }
}
