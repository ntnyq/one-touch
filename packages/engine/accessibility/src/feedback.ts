/**
 * Send localized changes to a host live region.
 * @param publish - Host writer, including an empty string to clear.
 * @returns A function suppressing consecutive duplicate messages.
 * @example
 * ```typescript
 * import { createAnnouncer } from 'one-touch/accessibility'
 * const announce=createAnnouncer(console.log)
 * announce("Moved to row 2") // true
 * ```
 */
export function createAnnouncer(publish: (message: string) => void) {
  let previous = ''

  return (message: string) => {
    if (message === previous) {
      return false
    }

    publish(message)
    previous = message

    return true
  }
}

/**
 * Read the current motion preference for each transition.
 * @param prefersReducedMotion - Host preference getter.
 * @returns A duration mapper returning zero milliseconds when motion is reduced.
 * @example
 * ```typescript
 * import { createReducedMotion } from 'one-touch/accessibility'
 * createReducedMotion(()=>true)(200) // 0
 * ```
 */
export function createReducedMotion(prefersReducedMotion: () => boolean) {
  return (durationMs: number) => {
    if (!Number.isFinite(durationMs) || durationMs < 0) {
      throw new RangeError('Invalid duration')
    }

    return prefersReducedMotion() ? 0 : durationMs
  }
}
