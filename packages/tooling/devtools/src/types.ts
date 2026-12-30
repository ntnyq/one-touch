import type { GestureInput } from '@one-touch/core'
import type { RECORDING_VERSION } from './constants.ts'

/**
 * Serializable input snapshots in dispatch order.
 */
export interface Recording {
  /**
   * Format revision, independent of package versions.
   */
  readonly version: typeof RECORDING_VERSION
  /**
   * Relative timestamps preserve gaps between sessions.
   */
  readonly frames: readonly Omit<GestureInput, 'rawEvent'>[]
}

/**
 * Playback pacing controls.
 */
export interface ReplayOptions {
  /**
   * Positive wall-clock multiplier. Omit to execute immediately.
   */
  speed?: number
}
