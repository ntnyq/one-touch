/**
 * JSON schema with millisecond offsets from the first accepted frame.
 */
export const RECORDING_VERSION = 1

/**
 * Bound storage for an unattended device capture.
 */
export const PROFILE_DEFAULTS = {
  /**
   * Accepted frames across all recorded sessions.
   */
  maxFrames: 4096,
} as const satisfies { maxFrames: number }
