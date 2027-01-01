import { TRACE } from '@one-touch/manager'
import type { GestureTrace } from '@one-touch/manager'
import { summarizePlugins } from './lifecycle.ts'

/**
 * Inspect manager dispatch without retaining native events or gesture payloads.
 * @returns A trace callback, snapshot reader and history reset.
 * @example
 * ```typescript
 * import { createDebugger } from 'one-touch/devtools'
 * import { createGesture } from 'one-touch'
 * const inspector = createDebugger()
 * createGesture({ trace: inspector.trace }).destroy()
 * inspector.getState().isDestroyed // true
 * ```
 */
export function createDebugger() {
  const timeline: GestureTrace[] = []
  let contacts = 0
  let isDestroyed = false

  function trace(entry: GestureTrace) {
    timeline.push({
      ...entry,
    })

    if (entry.kind === TRACE.input) {
      contacts = entry.contacts
      isDestroyed = false
    }

    if (entry.kind === TRACE.reset || entry.kind === TRACE.destroy) {
      contacts = 0
      isDestroyed = entry.kind === TRACE.destroy
    }
  }

  return {
    /**
     * Record one manager notification in dispatch order.
     * @param entry - Metadata supplied by the manager.
     * @example
     * ```typescript
     * import { createDebugger } from 'one-touch/devtools'
     * createDebugger().trace({kind:'reset',timeStamp:0})
     * ```
     */
    trace,
    /**
     * Read the current contact count, lifetime and dispatch history.
     * @returns A snapshot independent of subsequent clear operations.
     * @example
     * ```typescript
     * import { createDebugger } from 'one-touch/devtools'
     * createDebugger().getState().contacts // 0
     * ```
     */
    getState() {
      return {
        /**
         * Active contact count at the latest input, reset or destruction.
         */
        contacts,
        /**
         * Whether the last lifecycle transition destroyed the manager.
         */
        isDestroyed,
        /**
         * Trace entries in dispatch order since the last clear().
         */
        timeline: timeline.slice(),
        /**
         * Failure entries from this timeline in dispatch order.
         */
        failures: timeline.filter(entry => entry.kind === TRACE.failure),
      }
    },
    /**
     * Summarize lifecycle records since the last clear, including failed calls.
     * @param inventory - Optional selection in getPlugins() registration order.
     * @returns Call count and inclusive millisecond statistics by plugin and phase.
     * @example
     * ```typescript
     * import { createDebugger } from 'one-touch/devtools'
     * import { createGesture } from 'one-touch'
     * const inspector = createDebugger()
     * const manager = createGesture({ trace: inspector.trace, lifecycleNow: () => performance.now() })
     * const setup = inspector.getPluginStats(manager.getPlugins())
     * manager.destroy()
     * ```
     */
    getPluginStats(inventory?: readonly { readonly name: string }[]) {
      return summarizePlugins(timeline, inventory)
    },
    /**
     * Discard history while preserving the current manager state.
     * @example
     * ```typescript
     * import { createDebugger } from 'one-touch/devtools'
     * createDebugger().clear()
     * ```
     */
    clear() {
      timeline.length = 0
    },
  }
}
