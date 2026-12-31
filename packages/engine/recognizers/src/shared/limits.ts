/**
 * Check resolved comparison limits once at setup. Positive infinity removes
 * an upper bound or prevents reaching a lower bound.
 * @param limits - Nonnegative thresholds keyed by public option name.
 */
export function assertLimits(limits: Record<string, number>) {
  for (const [name, value] of Object.entries(limits)) {
    if (typeof value !== 'number' || !(value >= 0)) {
      throw new RangeError(`Invalid gesture limit: ${name}`)
    }
  }
}

/**
 * Reject invalid timer delays before any input can schedule a callback.
 * @param delay - Nonnegative finite milliseconds.
 */
export function assertDelay(delay: number) {
  if (!Number.isFinite(delay) || delay < 0) {
    throw new RangeError('Expected a finite nonnegative timer delay')
  }
}

/**
 * Validate stationary hold options shared by press recognizers.
 * @param delay - Time before activation in milliseconds.
 * @param tolerance - Maximum displacement in input units.
 */
export function assertHold(delay: number, tolerance: number) {
  assertDelay(delay)
  assertLimits({
    tolerance,
  })
}
