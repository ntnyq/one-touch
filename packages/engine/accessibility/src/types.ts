import type { PHASE } from './constants.ts'

/**
 * A handled key and its proposed or final result.
 */
export interface KeyboardChange<T> {
  /**
   * Stage of the active interaction.
   */
  readonly phase: (typeof PHASE)[keyof typeof PHASE]
  /**
   * Value captured on activation.
   */
  readonly initial: T
  /**
   * Current value, restored on cancellation.
   */
  readonly value: T
}
