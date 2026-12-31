import type { GestureInstance } from '@one-touch/core'

/**
 * Release a failed playback without masking its original error.
 * @param gesture - Session owned by the playback or inspection.
 */
export function destroyAfterFailure(gesture: GestureInstance) {
  try {
    gesture.destroy()
  } catch {
    /* The caller rethrows the playback error. */
  }
}
