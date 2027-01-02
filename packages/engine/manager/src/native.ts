import type { PluginHooks } from '@one-touch/plugin'
import { attemptCleanup } from './cleanup.ts'
import type { Runtime } from './runtime.ts'
import type { PluginRegistration } from './types.ts'

/**
 * Native actions claimed before first-frame filters can run.
 */
type Restrictions = NonNullable<PluginHooks<unknown>['blockNative']>

/**
 * Keep observers across successful runtime replacements and out of frame dispatch.
 * @param current - Read the committed installation.
 * @returns Immediate subscription, refresh and permanent cleanup.
 */
export function createNativeObserver<
  TPlugins extends readonly PluginRegistration[],
  TRaw,
>(current: () => Runtime<TPlugins, TRaw>) {
  const listeners = new Set<(blocked: Restrictions) => void>()

  let latest: Restrictions | undefined

  function observe(listener: (blocked: Restrictions) => void) {
    const forward = (blocked: Restrictions) => listener(blocked)

    if (!current().isDestroyed) {
      listeners.add(forward)
    }

    try {
      if (listeners.size === 1) {
        latest = readRestrictions(current())
      }

      listener(latest ?? readRestrictions(current()))
    } catch (error) {
      listeners.delete(forward)

      throw error
    }

    return () => listeners.delete(forward)
  }

  function notify(previous?: Runtime<TPlugins, TRaw>) {
    if (!listeners.size || current() === previous) {
      return
    }

    const blocked = readRestrictions(current())
    const errors: unknown[] = []

    if (latest && hasSameRestrictions(latest, blocked)) {
      return
    }

    latest = blocked
    const pending = [...listeners]

    // Nested updates publish a newer snapshot to every remaining observer.
    for (const listener of pending) {
      if (latest !== blocked) {
        break
      }

      if (listeners.has(listener)) {
        attemptCleanup(() => listener(blocked), errors)
      }
    }

    if (errors.length) {
      throw errors[0]
    }
  }

  return {
    observe,
    notify,
    destroy() {
      try {
        current().clear(true)
      } finally {
        if (current().isDestroyed) {
          listeners.clear()
          latest = undefined
        }
      }
    },
  }
}

/**
 * Combine installed restrictions before first-frame predicates can run.
 * @param runtime - Installation that currently receives input.
 * @returns An immutable snapshot shared by listeners.
 */
function readRestrictions<TPlugins extends readonly PluginRegistration[], TRaw>(
  runtime: Runtime<TPlugins, TRaw>,
) {
  const restrictions: Restrictions[] = []

  if (!runtime.isPaused && !runtime.isDestroyed) {
    for (const [index, lifecycle] of runtime.hooks.entries()) {
      const blocked = lifecycle.hooks?.blockNative
      const plugin = runtime.config.plugins[index]

      if (blocked && plugin && !runtime.disabledPlugins.has(plugin.name)) {
        restrictions.push(blocked)
      }
    }
  }

  return Object.freeze({
    panX: restrictions.some(item => item.panX === true),
    panY: restrictions.some(item => item.panY === true),
    pinchZoom: restrictions.some(item => item.pinchZoom === true),
    doubleTapZoom: restrictions.some(item => item.doubleTapZoom === true),
  })
}

/**
 * Suppress equivalent updates, including reentrant requests from subscribers.
 * @param previous - Last published native restrictions.
 * @param next - Restrictions of the committed installation.
 * @returns Whether the allowed browser actions are unchanged.
 */
function hasSameRestrictions(previous: Restrictions, next: Restrictions) {
  return (
    previous.panX === next.panX
    && previous.panY === next.panY
    && previous.pinchZoom === next.pinchZoom
    && previous.doubleTapZoom === next.doubleTapZoom
  )
}
