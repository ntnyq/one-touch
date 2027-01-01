import { OUTCOME, TRACE } from './constants.ts'
import type { GestureTrace } from './types.ts'

/**
 * Largest delay in milliseconds that fits in a signed 32-bit host timer.
 */
const MAX_TIMER_DELAY_MS = 2147483647

/**
 * Diagnostic fields shared by timed operations.
 */
type Lifecycle = Extract<GestureTrace, { kind: typeof TRACE.lifecycle }>

/**
 * Run an operation exactly once, preserving its return value or exception.
 */
export type Measure = <T>(phase: Lifecycle['phase'], run: () => T) => T

/**
 * Ignore failures of the diagnostic clock so cleanup still runs.
 * @param now - Monotonic millisecond source.
 * @returns Clock reading or NaN to discard the sample.
 */
function readTime(now: () => number) {
  try {
    return now()
  } catch {
    return Number.NaN
  }
}

/**
 * Capture logical time on entry and report inclusive duration on exit.
 * @param runtime - Installation providing the active logical time and diagnostics.
 * @param plugin - Name in the validated plugin inventory.
 * @returns Timing wrapper only when both options are present.
 */
export function createMeasurement(
  runtime: {
    timeStamp: number
    config: {
      trace?: (entry: GestureTrace) => void
      lifecycleNow?: () => number
    }
  },
  plugin: string,
): Measure | undefined {
  const { trace, lifecycleNow } = runtime.config

  if (!trace || !lifecycleNow) {
    return undefined
  }

  return (phase, run) => {
    const { timeStamp } = runtime
    const start = readTime(lifecycleNow)
    let outcome: Lifecycle['outcome'] = OUTCOME.error

    try {
      const result = run()

      outcome = OUTCOME.success

      return result
    } finally {
      const durationMs = readTime(lifecycleNow) - start

      if (Number.isFinite(durationMs) && durationMs >= 0) {
        try {
          trace({
            kind: TRACE.lifecycle,
            plugin,
            phase,
            outcome,
            durationMs,
            timeStamp,
          })
        } catch {
          // A diagnostic failure must not replace a plugin error or interrupt cleanup.
        }
      }
    }
  }
}

/**
 * Schedule work on the platform clock.
 * @param delay - Milliseconds before dispatch.
 * @param run - Deferred plugin operation.
 * @returns Cancellation function.
 */
export function scheduleTimer(delay: number, run: () => void) {
  if (delay > MAX_TIMER_DELAY_MS) {
    throw new RangeError('Host timer delay too large')
  }

  const id = setTimeout(run, delay)

  return () => clearTimeout(id)
}
