import type { GestureInput, InputType, TouchPoint } from '@one-touch/core'

/**
 * Copy each sample so later mutations cannot change earlier frames.
 * @param point - Contact supplied by the caller.
 * @returns A shallow copy independent of later coordinate changes.
 */
function copyPoint(point: TouchPoint) {
  return {
    ...point,
  }
}

/**
 * Copy contact snapshots without validating session transitions.
 * @param type - Input phase.
 * @param options - Changed contacts default to the active list, time to zero.
 * @returns An independent frame retaining raw event identity.
 * @example
 * ```typescript
 * import { createInput } from '@one-touch/test-utils'
 * createInput('start', { points: [{ id: 1, x: 0, y: 0 }] }).timeStamp // 0
 * ```
 */
export function createInput<TRaw = unknown>(
  type: InputType,
  options: Partial<Omit<GestureInput<TRaw>, 'type'>> = {},
): GestureInput<TRaw> {
  const { points = [], changedPoints = points, timeStamp = 0 } = options

  return {
    ...options,
    type,
    timeStamp,
    points: points.map(copyPoint),
    changedPoints: changedPoints.map(copyPoint),
  }
}
