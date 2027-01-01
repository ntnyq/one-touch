import { restrictPath } from '@one-touch/constraints'
import {
  getAngle,
  getDistance,
  subtract,
  normalize,
  multiply,
} from '@one-touch/math'
import type { Point } from '@one-touch/math'
import { clamp } from '@one-touch/physics'
import { DEFAULTS } from './constants.ts'
import type { JoystickOptions, RangeOptions } from './types.ts'

/**
 * Constrain a pointer to a polyline.
 * @param vertices - Nonempty ordered path, copied once.
 * @returns A projector taking the pointer and optional offset from the handle to the initial press. Ties favor the earliest segment.
 * @example
 * ```typescript
 * import { createPathDrag } from 'one-touch/interactions'
 * createPathDrag([{x:0,y:0},{x:10,y:0}])({x:4,y:8}) // {x:4,y:0}
 * ```
 */
export function createPathDrag(vertices: readonly Point[]) {
  const project = restrictPath(vertices)

  return (pointer: Point, grabOffset?: Point) =>
    project(grabOffset ? subtract(pointer, grabOffset) : pointer)
}

/**
 * Map a circular drag to directional input.
 * @param options - Radius and inactive inner distance.
 * @returns A calculator taking center and pointer, returning normalized vector, strength and clockwise degrees.
 * @example
 * ```typescript
 * import { createJoystick } from 'one-touch/interactions'
 * createJoystick({radius:10})({x:0,y:0},{x:0,y:20}).angle // 90
 * ```
 */
export function createJoystick(options: JoystickOptions) {
  const { radius, deadZone = DEFAULTS.joystick.deadZone } = options

  if (!Number.isFinite(radius) || !(deadZone >= 0 && deadZone < radius)) {
    throw new RangeError('Invalid joystick radii')
  }

  return (center: Point, pointer: Point) => {
    const length = getDistance(center, pointer)
    const strength = clamp((length - deadZone) / (radius - deadZone), 0, 1)

    return {
      strength,
      angle: strength ? getAngle(center, pointer) : 0,
      vector: strength
        ? multiply(normalize(subtract(pointer, center)), strength)
        : {
            x: 0,
            y: 0,
          },
    }
  }
}

/**
 * Move one slider thumb without crossing its neighbor.
 * @param options - Finite bounds and optional increment.
 * @returns A calculator taking a value or ordered pair, normalized track position and optional thumb index.
 * @example
 * ```typescript
 * import { createRange } from 'one-touch/interactions'
 * createRange({min:0,max:10})([2,8],0.9,0) // [8,8]
 * ```
 */
export function createRange(options: RangeOptions) {
  const { min, max, step = DEFAULTS.range.step } = options

  if (
    ![min, max, step, max - min].every(Number.isFinite)
    || min > max
    || step < 0
  ) {
    throw new RangeError('Invalid slider bounds')
  }

  function move(value: number, progress: number): number
  function move(
    value: readonly [number, number],
    progress: number,
    thumb: 0 | 1,
  ): [number, number]

  function move(
    value: number | readonly [number, number],
    progress: number,
    thumb?: 0 | 1,
  ): number | [number, number] {
    const fraction = clamp(progress, 0, 1)
    const offset = fraction * (max - min)
    const next =
      fraction === 1
        ? max
        : clamp(
            min + (step ? Math.round(offset / step) * step : offset),
            min,
            max,
          )

    if (typeof value === 'number') {
      clamp(value, min, max)

      return next
    }

    const [low, high] = value

    if (
      clamp(low, min, max) !== low
      || clamp(high, min, max) !== high
      || low > high
      || (thumb !== 0 && thumb !== 1)
    ) {
      throw new RangeError('Invalid slider pair')
    }

    return thumb === 0
      ? [Math.min(next, high), high]
      : [low, Math.max(next, low)]
  }

  return move
}
