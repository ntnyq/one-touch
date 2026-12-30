import { INPUT_TYPE } from '@one-touch/core'
import { patchOptions } from './options.ts'
import { Runtime } from './runtime.ts'
import type {
  GestureManager,
  ManagerOptions,
  PluginRegistration,
} from './types.ts'

/**
 * Install a fixed plugin tuple on an isolated core session.
 * @param config - Plugins, configuration overrides and callbacks.
 * @returns Session with subscriptions limited to registered events.
 * @example
 * ```typescript
 * import { createManager } from 'one-touch/manager'
 * import { createPan } from 'one-touch/recognizers'
 * const gesture = createManager({ plugins: [createPan({ threshold: 8 })] })
 * gesture.subscribe('pan', event => console.log(event.delta))
 * ```
 */
export function createManager<
  const TPlugins extends readonly PluginRegistration[],
  TRaw = unknown,
>(config: ManagerOptions<TPlugins, TRaw>): GestureManager<TPlugins, TRaw> {
  let runtime = new Runtime(config)
  let isUpdating = false

  const manager: GestureManager<TPlugins, TRaw> = {
    getState: () => runtime.session.getState(),
    get extensions() {
      return runtime.extensions
    },
    updateOptions(patch) {
      if (isUpdating || runtime.isCleaning || runtime.isDestroyed) {
        return
      }

      isUpdating = true

      try {
        const previous = runtime

        runtime = replace(previous, patch)

        if (runtime !== previous) {
          previous.clear(true, false)
        }
      } finally {
        isUpdating = false
      }
    },
    once(key, listener) {
      const stop = manager.subscribe(key, event => {
        stop()
        listener(event)
      })

      return stop
    },
    subscribe(key, listener) {
      return listen(runtime.listeners.get(key), key, listener)
    },
    feed(input) {
      if (runtime.isDestroyed) {
        return undefined
      }

      return runtime.execute(
        () => runtime.session.feed(input),
        input.type === INPUT_TYPE.cancel && !!runtime.session.getState(),
      )
    },
    cancel: () => runtime.cancel(),
    disable: name => setEnabled(runtime, false, name),
    enable: name => setEnabled(runtime, true, name),
    pause: () => setEnabled(runtime, false),
    resume: () => setEnabled(runtime, true),
    reset() {
      runtime.clear()
    },
    destroy() {
      runtime.clear(true)
    },
  }

  return manager
}

/**
 * Finish cancellation with the old hooks before transferring live controls.
 * @param current - Runtime owning the active session.
 * @param patch - Registered recognizer settings.
 * @returns The runtime for subsequent calls.
 */
function replace<TPlugins extends readonly PluginRegistration[], TRaw>(
  current: Runtime<TPlugins, TRaw>,
  patch: object,
) {
  const config = patchOptions(current.config, patch)

  if (!config) {
    return current
  }

  const next = new Runtime(config, current)

  try {
    current.cancel()
  } catch (error) {
    try {
      next.clear(true, false)
    } catch {
      /* Preserve the cancellation error. */
    }

    throw error
  }

  // A cancellation listener can destroy the manager or change subscriptions.
  if (current.isDestroyed) {
    next.clear(true, false)

    return current
  }

  for (const name of current.disabledPlugins) {
    next.disabledPlugins.add(name)
  }

  if (current.isPaused) {
    next.setPaused(true)
  }

  return next
}

/**
 * Change membership only at a clean session boundary. Shared measurements,
 * queued emissions and timers cannot carry over to the new participant set.
 * @param runtime - Active session and registrations.
 * @param isEnabled - Whether to accept input.
 * @param name - Plugin name, or omit for the entire manager.
 */
function setEnabled<TPlugins extends readonly PluginRegistration[], TRaw>(
  runtime: Runtime<TPlugins, TRaw>,
  isEnabled: boolean,
  name?: string,
) {
  if (runtime.isDestroyed || runtime.isCleaning) {
    return
  }

  if (name === undefined) {
    if (isEnabled) {
      runtime.setPaused(false)
    } else {
      try {
        runtime.cancel()
      } finally {
        runtime.setPaused(true)
      }
    }

    return
  }

  if (!runtime.registry.has(name)) {
    throw new Error(`Unknown gesture plugin: ${name}`)
  }

  if (runtime.disabledPlugins.has(name) === isEnabled) {
    runtime.cancel()

    if (isEnabled) {
      runtime.disabledPlugins.delete(name)
    } else {
      runtime.disabledPlugins.add(name)
    }
  }
}

/**
 * Preserve independent subscriptions when the same callback is used twice.
 * @param listeners - Shared listeners for this key across option updates.
 * @param key - Registered event name.
 * @param listener - Typed event handler.
 * @returns Removal function for this registration only.
 */
function listen(
  listeners: Set<(data: unknown) => void> | undefined,
  key: string,
  listener: (event: never) => void,
) {
  if (!listeners) {
    throw new Error(`Unknown gesture event: ${key}`)
  }

  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Dispatch selects listeners by their registered key.
  const invoke = listener as (payload: unknown) => void
  const notify = (payload: unknown) => invoke(payload)

  listeners.add(notify)

  return () => {
    listeners.delete(notify)
  }
}
