import { createLogicalClock } from '@one-touch/manager'
import type { TestClock } from './types.ts'

/**
 * Validate the full interval before starting a synthetic gesture.
 * @param clock - Source of the current logical time in milliseconds.
 * @param ms - Nonnegative duration in milliseconds.
 * @returns The absolute deadline in milliseconds.
 * @throws RangeError if the duration is negative or the deadline is nonfinite.
 */
export function computeDeadline(clock: Pick<TestClock, 'getTime'>, ms: number) {
  const target = clock.getTime() + ms

  if (ms < 0 || !Number.isFinite(target)) {
    throw new RangeError('Invalid duration')
  }

  return target
}

/**
 * Create an isolated, synchronous clock without replacing host timers.
 * @returns A manager-compatible test clock.
 * @example
 * ```typescript
 * import { createTestClock } from '@one-touch/test-utils'
 * const clock = createTestClock()
 * clock.advance(50)
 * clock.getTime() // 50
 * ```
 */
export function createTestClock(): TestClock {
  const { clock, advanceTo, getPendingCount, clear } = createLogicalClock()

  return {
    ...clock,
    getPendingCount,
    clear,
    advance(ms) {
      const delays = advanceTo(computeDeadline(clock, ms))

      while (delays.next().done !== true) {
        // Consume deadlines synchronously without wall-clock waits.
      }
    },
  }
}
