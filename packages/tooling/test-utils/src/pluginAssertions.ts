import type {
  GestureManager,
  PluginEvents,
  PluginRegistration,
} from '@one-touch/manager'

/**
 * Correlate each recorded event name with the payload declared by its owner.
 */
export type PluginEvent<
  P extends PluginRegistration,
  K extends P['events'][number] = P['events'][number],
> = {
  [Name in K]: {
    /**
     * Event declared by an installed plugin.
     */
    name: Name
    /**
     * Original payload delivered to the subscriber.
     */
    payload: PluginEvents<P>[Name]
  }
}[K]

/**
 * Narrow a history entry and its payload together using the recorded name.
 * @param entry - One recorded plugin event.
 * @param name - Event requested by the assertion.
 * @returns Whether the entry belongs to that event.
 */
function hasEventName<
  P extends PluginRegistration,
  K extends P['events'][number],
>(entry: PluginEvent<P>, name: K): entry is PluginEvent<P, K> {
  return entry.name === name
}

/**
 * Public events from all registrations, keyed by event name.
 */
type Events<T extends readonly PluginRegistration[]> = PluginEvents<T[number]>

/**
 * Capabilities of the current installation, keyed by plugin name.
 */
type Extensions<T extends readonly PluginRegistration[]> =
  GestureManager<T>['extensions']

/**
 * Synchronous checks over the tester's retained history and current extensions.
 */
export interface PluginAssertions<T extends readonly PluginRegistration[]> {
  /**
   * Check every recorded event in order, including repeated names.
   * @param expected - Complete event sequence since creation, or an empty array for an empty history.
   * @example
   * ```typescript
   * import { createPluginTester } from '@one-touch/test-utils'
   * import { createTap } from 'one-touch/recognizers'
   * const tester = createPluginTester(createTap())
   * tester.tap()
   * tester.assertEvents(['tap'])
   * tester.destroy()
   * ```
   */
  assertEvents(expected: readonly T[number]['events'][number][]): void
  /**
   * Count occurrences of one event in the recorded history across sessions.
   * @param name - Registered event name.
   * @param expected - Exact count, including zero for an absent event.
   * @example
   * ```typescript
   * import { createPluginTester } from '@one-touch/test-utils'
   * import { createTap } from 'one-touch/recognizers'
   * const tester = createPluginTester(createTap())
   * tester.tap()
   * tester.assertEventCount('doubleTap', 0)
   * tester.destroy()
   * ```
   */
  assertEventCount(name: T[number]['events'][number], expected: number): void
  /**
   * Find a recorded event or throw if none matches.
   * @param name - Registered event name.
   * @param matches - Optional synchronous predicate on the event payload.
   * @returns The first matching payload in delivery order.
   * @example
   * ```typescript
   * import { createPluginTester } from '@one-touch/test-utils'
   * import { createTap } from 'one-touch/recognizers'
   * const tester = createPluginTester(createTap())
   * tester.tap({ x: 8 })
   * tester.assertEvent('tap', frame => frame.center.x === 8)
   * tester.destroy()
   * ```
   */
  assertEvent<K extends T[number]['events'][number]>(
    name: K,
    matches?: (payload: Events<T>[NoInfer<K>]) => boolean,
  ): Events<T>[K]
  /**
   * Check the extension belonging to the current plugin installation.
   * @param name - Registered plugin exposing an extension.
   * @param matches - Synchronous predicate on the live extension.
   * @returns The extension that passed the check.
   * @example
   * ```typescript
   * import { createPluginTester } from '@one-touch/test-utils'
   * import { createLongPress } from 'one-touch/recognizers'
   * const tester = createPluginTester(createLongPress())
   * tester.press()
   * tester.assertExtension('longPress', hold => hold.isPending())
   * tester.destroy()
   * ```
   */
  assertExtension<K extends keyof Extensions<T> & string>(
    name: K,
    matches: (extension: Extensions<T>[NoInfer<K>]) => boolean,
  ): Extensions<T>[K]
}

/**
 * Read history without consuming it and resolve extensions again after option updates.
 * @param events - Live event history spanning resets.
 * @param gesture - Manager that owns the current installation.
 * @returns Checks that throw ordinary errors without a test framework dependency.
 */
export function createPluginAssertions<T extends readonly PluginRegistration[]>(
  events: readonly PluginEvent<T[number]>[],
  gesture: GestureManager<T>,
): PluginAssertions<T> {
  return {
    assertEvents(expected) {
      const actual = events.map(entry => entry.name)

      if (
        actual.length !== expected.length
        || actual.some((name, index) => name !== expected[index])
      ) {
        throw new Error(
          `Expected events ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}`,
        )
      }
    },
    assertEventCount(name, expected) {
      const count = events.reduce(
        (total, entry) => total + Number(entry.name === name),
        0,
      )

      if (count !== expected) {
        throw new Error(
          `Expected ${expected} occurrences of ${name}, received ${count}`,
        )
      }
    },
    assertEvent<K extends T[number]['events'][number]>(
      name: K,
      matches?: (payload: Events<T>[K]) => boolean,
    ) {
      for (const entry of events) {
        if (
          hasEventName<T[number], K>(entry, name)
          && (!matches || matches(entry.payload))
        ) {
          return entry.payload
        }
      }

      throw new Error(`No matching event: ${name}`)
    },
    assertExtension(name, matches) {
      const { extensions } = gesture

      if (!Object.hasOwn(extensions, name)) {
        throw new Error(`Missing plugin extension: ${name}`)
      }

      const extension = extensions[name]

      if (!matches(extension)) {
        throw new Error(`Unexpected extension state: ${name}`)
      }

      return extension
    },
  }
}
