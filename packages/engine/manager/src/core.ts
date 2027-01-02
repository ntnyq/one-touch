import { attemptCleanup } from './cleanup.ts'
import { createNativeObserver } from './native.ts'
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
  const getRuntime = () => runtime
  const native = createNativeObserver(getRuntime)

  const manager: GestureManager<TPlugins, TRaw> = {
    observeNativeBehavior: native.observe,
    getPlugins: () => runtime.inspection.getPlugins(),
    getDependencyGraph: () => runtime.inspection.getDependencyGraph(),
    getPluginOptions: name => runtime.inspection.getPluginOptions(name),
    getState: () => runtime.session.getState(),
    get extensions() {
      return runtime.extensions
    },
    updateOptions(patch) {
      if (isUpdating || runtime.isCleaning || runtime.isDestroyed) {
        return
      }

      const previous = runtime

      isUpdating = true
      runWithNotification(
        () => {
          runtime = replaceRuntime(previous, patch)

          if (runtime !== previous) {
            previous.clear(true, false)
          }
        },
        () => {
          isUpdating = false
          native.notify(previous)
        },
      )
    },
    once(key, listener) {
      const stop = manager.subscribe(key, event => {
        stop()
        listener(event)
      })

      return stop
    },
    subscribe(key, listener) {
      return subscribeToEvent(runtime.listeners.get(key), key, listener)
    },
    feed: input => runtime.feed(input),
    cancel: () => runtime.cancel(),
    disable: name => setEnabled(getRuntime, native.notify, false, name),
    enable: name => setEnabled(getRuntime, native.notify, true, name),
    reset: () => runtime.clear(),
    destroy: () => native.destroy(),
  }

  return manager
}

/**
 * Publish committed state after cleanup and preserve the earliest failure.
 * @param run - Cancel input or replace the active installation.
 * @param notify - Synchronize native restrictions even if teardown failed.
 */
function runWithNotification(run: () => void, notify: () => void) {
  const errors: unknown[] = []

  attemptCleanup(run, errors)
  attemptCleanup(notify, errors)

  if (errors.length) {
    throw errors[0]
  }
}

/**
 * Finish cancellation with the old hooks before transferring live controls.
 * @param current - Runtime owning the active session.
 * @param patch - Registered recognizer settings.
 * @returns The runtime for subsequent calls.
 */
function replaceRuntime<TPlugins extends readonly PluginRegistration[], TRaw>(
  current: Runtime<TPlugins, TRaw>,
  patch: object,
) {
  const replacement = patchOptions(
    current.config,
    patch,
    current.inspection.overrides,
  )

  if (!replacement) {
    return current
  }

  const next = new Runtime(replacement.config, current, replacement.overrides)

  try {
    current.cancel()

    if (!current.isDestroyed) {
      syncInputControls(current, next)
    }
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

  return next
}

/**
 * Apply changes made by cancellation listeners and discard work scheduled
 * during setup under the previous input controls.
 * @param current - Live manager after cancellation.
 * @param next - Replacement initialized before cancellation.
 */
function syncInputControls<
  TPlugins extends readonly PluginRegistration[],
  TRaw,
>(current: Runtime<TPlugins, TRaw>, next: Runtime<TPlugins, TRaw>) {
  if (
    current.isPaused === next.isPaused
    && current.disabledPlugins.size === next.disabledPlugins.size
    && [...current.disabledPlugins].every(name =>
      next.disabledPlugins.has(name),
    )
  ) {
    return
  }

  next.setPaused(current.isPaused)
  next.disabledPlugins.clear()

  for (const name of current.disabledPlugins) {
    next.disabledPlugins.add(name)
  }

  next.clear(false, false)
}

/**
 * Change membership only at a clean session boundary.
 * A cancel listener can replace the runtime. Apply the change to the live instance.
 * @param getRuntime - Read the active instance after synchronous cancellation.
 * @param notify - Publish committed changes after cancellation.
 * @param isEnabled - Whether to accept input.
 * @param name - Plugin name, or omit for the entire manager.
 */
function setEnabled<TPlugins extends readonly PluginRegistration[], TRaw>(
  getRuntime: () => Runtime<TPlugins, TRaw>,
  notify: () => void,
  isEnabled: boolean,
  name?: string,
) {
  const runtime = getRuntime()

  if (runtime.isDestroyed || runtime.isCleaning) {
    return
  }

  if (name === undefined) {
    if (isEnabled) {
      runtime.setPaused(false)
      notify()
    } else {
      runWithNotification(
        () => runtime.cancel(),
        () => {
          getRuntime().setPaused(true)
          notify()
        },
      )
    }

    return
  }

  if (!runtime.registry.has(name)) {
    throw new Error(`Unknown gesture plugin: ${name}`)
  }

  if (runtime.disabledPlugins.has(name) === isEnabled) {
    runtime.cancel()

    if (isEnabled) {
      getRuntime().disabledPlugins.delete(name)
    } else {
      getRuntime().disabledPlugins.add(name)
    }

    notify()
  }
}

/**
 * Preserve independent subscriptions when the same callback is used twice.
 * @param listeners - Shared listeners for this key across option updates.
 * @param key - Registered event name.
 * @param listener - Typed event handler.
 * @returns Removal function for this registration only.
 */
function subscribeToEvent(
  listeners: Set<(data: unknown) => void> | undefined,
  key: string,
  listener: (event: never) => void,
) {
  if (!listeners) {
    throw new Error(`Unknown gesture event: ${key}`)
  }

  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Dispatch selects listeners by their registered key.
  const invoke = listener as (payload: unknown) => void
  /**
   * Forward the event through the subscriber's invocation wrapper.
   */
  const notifySubscriber = (payload: unknown) => invoke(payload)

  listeners.add(notifySubscriber)

  return () => {
    listeners.delete(notifySubscriber)
  }
}
