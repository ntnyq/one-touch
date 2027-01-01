import type { NativeMotion } from './types.ts'

/**
 * Native motion defaults apply independently to each shared value.
 */
export const MOTION_DEFAULTS = {
  /**
   * Clamp to the nearest edge during movement.
   */
  overscroll: 0,
  /**
   * Hold the release position unless snapping or returning from overscroll.
   */
  decay: false,
} as const satisfies Required<Pick<NativeMotion, 'overscroll' | 'decay'>>
