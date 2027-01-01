import { TURN_DEGREES } from './constants.ts'

/**
 * Interpolate or extrapolate linearly.
 * @param start - Value at zero.
 * @param end - Value at one.
 * @param t - Unclamped progress.
 * @returns Mapped value.
 * @example
 * ```typescript
 * import { lerp } from 'one-touch/math'
 * lerp(10, 20, 0.5) // 15
 * ```
 */
export function lerp(start: number, end: number, t: number) {
  'worklet'

  return start + (end - start) * t
}

/**
 * Find progress in a directed interval.
 * @param start - First endpoint.
 * @param end - Second endpoint.
 * @param value - Position on the same axis.
 * @returns Unclamped progress, or zero for equal endpoints.
 * @example
 * ```typescript
 * import { inverseLerp } from 'one-touch/math'
 * inverseLerp(10, 0, 8) // 0.2
 * ```
 */
export function inverseLerp(start: number, end: number, value: number) {
  'worklet'

  return start === end ? 0 : (value - start) / (end - start)
}

/**
 * Transfer progress between directed intervals.
 * @param value - Input position.
 * @param inStart - Input start.
 * @param inEnd - Input end.
 * @param outStart - Output start.
 * @param outEnd - Output end.
 * @returns Extrapolated value, or outStart for a collapsed input.
 * @example
 * ```typescript
 * import { mapRange } from 'one-touch/math'
 * mapRange(25, 0, 100, 0, 1) // 0.25
 * ```
 */
// oxlint-disable-next-line max-params -- Keep both directed ranges explicit without allocating tuples per sample.
export function mapRange(
  value: number,
  inStart: number,
  inEnd: number,
  outStart: number,
  outEnd: number,
) {
  'worklet'

  return lerp(outStart, outEnd, inverseLerp(inStart, inEnd, value))
}

/**
 * Wrap a clockwise angle to a signed half turn.
 * @param angle - Degrees including completed turns.
 * @returns Degrees in [-180, 180).
 * @example
 * ```typescript
 * import { normalizeAngle } from 'one-touch/math'
 * normalizeAngle(270) // -90
 * ```
 */
export function normalizeAngle(angle: number) {
  'worklet'
  const remainder = angle % TURN_DEGREES.full

  if (remainder >= TURN_DEGREES.half) {
    return remainder - TURN_DEGREES.full
  }

  if (remainder < -TURN_DEGREES.half) {
    return remainder + TURN_DEGREES.full
  }

  return remainder + 0
}

/**
 * Measure the shortest signed turn.
 * @param from - Previous angle in degrees.
 * @param to - Next angle in degrees.
 * @returns Clockwise degrees in [-180, 180).
 * @example
 * ```typescript
 * import { getAngleDelta } from 'one-touch/math'
 * getAngleDelta(179, -179) // 2
 * ```
 */
export function getAngleDelta(from: number, to: number) {
  'worklet'

  return normalizeAngle(to - from)
}
