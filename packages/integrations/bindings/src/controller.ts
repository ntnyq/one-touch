import type { GestureInstance } from '@one-touch/core'
import type { GestureTarget } from '@one-touch/dom'
import { createManager } from '@one-touch/manager'
import type {
  GestureManager,
  PluginInspection,
  PluginRegistration,
} from '@one-touch/manager'
import { createTouchHandlers } from '@one-touch/miniprogram'
import { CALLBACK_PREFIX } from '@one-touch/plugin'
import { createBrowserTarget } from './browser.ts'
import { collectSettings } from './settings.ts'
import type {
  GestureBinding,
  BindingPlugins,
  BindingSettings,
  PluginGestureOptions,
  PresetSelection,
} from './types.ts'

/**
 * Narrow a computed callback key from a validated plugin event.
 * @param value - Current option value.
 * @returns Whether the event has a listener.
 */
function isCallback(value: unknown): value is (payload: unknown) => void {
  return typeof value === 'function'
}

/**
 * A gesture subscription can outlive several installations of the same plugin.
 */
interface Subscription {
  /**
   * Event declared by the selected plugin.
   */
  name: string
  /**
   * Callback whose payload was checked against the registration tuple.
   */
  notify: (value: unknown) => void
}

/**
 * Each installation owns its browser listeners and subscription removers.
 */
type Installation<TRaw> = ReturnType<typeof installGesturePlugins<TRaw>>

/**
 * Keep input observers, event callbacks and DOM listeners local to one manager.
 * @param options - Configuration for a new session.
 * @param plugins - Ordered registrations for this installation.
 * @param settings - Validated map used to compare this update.
 * @returns Session with independent attachment and disposal operations.
 */
function installGesturePlugins<TRaw>(
  options: BindingSettings<TRaw>,
  plugins: readonly PluginRegistration[],
  settings: object,
) {
  // Reactive callers may edit the same options object before a rejected update.
  let { trace, onInput } = options
  const manager = createManager<typeof plugins, TRaw>({
    options: {
      ...settings,
    },
    plugins,
    ...(options.pointerCancel !== undefined && {
      pointerCancel: options.pointerCancel,
    }),
    ...(options.mapPoint && {
      mapPoint: options.mapPoint,
    }),
    ...(options.clock && {
      clock: options.clock,
    }),
    ...(options.lifecycleNow && {
      lifecycleNow: options.lifecycleNow,
    }),
    ...(trace && {
      trace: entry => trace?.(entry),
    }),
    ...(options.rules && {
      rules: options.rules,
    }),
    onInput: frame => onInput?.(frame),
  })
  const browser = createBrowserTarget(manager)
  const updateCallbacks = createCallbackUpdater(manager, plugins)

  return {
    manager,
    plugins,
    stops: new Map<Subscription, () => void>(),
    ref: browser.ref,
    dispose: () => detachManager(browser.clear, manager),
    update(next: BindingSettings<TRaw>) {
      browser.update(next)
      trace = next.trace
      onInput = next.onInput
      updateCallbacks(next)
    },
  }
}

/**
 * Replace changed event callbacks without touching the manager's pending timers.
 * @param manager - Owner of the callback subscriptions.
 * @param plugins - Registrations that supply the event keys.
 * @returns An updater for the latest framework options.
 */
function createCallbackUpdater<TRaw>(
  manager: GestureManager<readonly PluginRegistration[], TRaw>,
  plugins: readonly PluginRegistration[],
) {
  const subscriptions = new Map<
    string,
    { callback: (payload: unknown) => void; stop: () => void }
  >()

  return (next: BindingSettings<TRaw>) => {
    for (const plugin of plugins) {
      for (const event of plugin.events) {
        const key =
          CALLBACK_PREFIX + event.charAt(0).toUpperCase() + event.slice(1)
        const callback: unknown = Reflect.get(next, key)

        const previous = subscriptions.get(event)

        if (previous?.callback === callback) {
          continue
        }

        previous?.stop()
        subscriptions.delete(event)

        if (isCallback(callback)) {
          subscriptions.set(event, {
            callback,
            stop: manager.subscribe(event, callback),
          })
        }
      }
    }
  }
}

/**
 * Bind exactly the supplied recognizers. No preset is installed.
 * @template TPlugins - Registration tuple defining accepted callbacks and rules.
 * @template TRaw - Host event forwarded to each callback.
 * @returns A controller that can be disposed and installed again.
 * @example
 * ```typescript
 * import { createPluginBinding } from '@one-touch/bindings'
 * import { createTap } from '@one-touch/recognizers'
 * const tap = createTap()
 * const controller = createPluginBinding<readonly [typeof tap]>()
 * controller.update({ plugins: [tap], onTap: event => console.log(event.center) })
 * controller.dispose()
 * ```
 */
export function createPluginBinding<
  const TPlugins extends readonly PluginRegistration[],
  TRaw = unknown,
>(): BindingController<
  TRaw,
  PluginGestureOptions<TPlugins, TRaw>,
  TPlugins,
  false
> {
  return createController<
    TRaw,
    PluginGestureOptions<TPlugins, TRaw>,
    TPlugins,
    false
  >(options => [...options.plugins], false)
}

/**
 * Lifecycle returned by both binding factories. Preserve member documentation
 * in declarations generated across module boundaries.
 */
export interface BindingController<
  TRaw,
  TOptions,
  TPlugins extends readonly PluginRegistration[],
  TPreset extends boolean,
  TOnly extends PresetSelection = PresetSelection,
> {
  /**
   * Stable gesture controls, mini program handlers and browser ref.
   */
  binding: GestureBinding<TRaw, TPlugins, TPreset, TOnly>
  /**
   * Install or refresh the manager after a component commit. Failed installation
   * leaves the last successful manager and its pending gestures intact.
   * @param options - Current settings and callbacks for this surface.
   * @example
   * ```typescript
   * import { createBinding } from '@one-touch/bindings'
   * const controller = createBinding()
   * controller.update({ onTap: console.log })
   * controller.dispose()
   * ```
   */
  update: (options: TOptions) => void
  /**
   * Detach browser listeners and destroy the current manager. A later update can reinstall it.
   * @example
   * ```typescript
   * import { createBinding } from '@one-touch/bindings'
   * const controller = createBinding()
   * controller.update({ onTap: console.log })
   * controller.dispose()
   * controller.update({})
   * controller.dispose()
   * ```
   */
  dispose: () => void
}

/**
 * Release the session even if detaching browser listeners fails.
 * @param clear - Detach the browser target.
 * @param manager - Session being replaced or disposed.
 */
function detachManager(
  clear: () => void,
  manager: Pick<GestureInstance, 'destroy'>,
) {
  try {
    clear()
  } catch (error) {
    try {
      manager.destroy()
    } catch {
      // Keep the first detach failure observable.
    }

    throw error
  }

  manager.destroy()
}

/**
 * Prepare a replacement without changing the live controls or detaching the target.
 * The manager handles its own setup failures. Later failures belong to the binding.
 * @param options - Requested framework settings and callbacks.
 * @param replacement - Newly installed plugins awaiting attachment.
 * @param attach - Restore enablement and live subscriptions in their original order.
 * @param getTarget - Read the host element after any ref changes during setup.
 * @returns An installation ready to receive input.
 */
function prepareInstallation<TRaw>(
  options: BindingSettings<TRaw>,
  replacement: Installation<TRaw>,
  attach: (installation: Installation<TRaw>) => void,
  getTarget: () => GestureTarget | null,
) {
  try {
    attach(replacement)
    replacement.update(options)
    replacement.ref(getTarget())

    return replacement
  } catch (error) {
    try {
      replacement.dispose()
    } catch {
      // The original attachment error takes precedence over cleanup errors.
    }

    throw error
  }
}

/**
 * Own the latest successful settings and browser target across framework updates.
 * @param resolvePlugins - Resolve the preset or explicit tuple only on a rebuild.
 * @param preset - Include built-in shortcuts in the settings comparison.
 * @returns Installation access and lifecycle operations for the shared controls.
 */
function createInstallations<TRaw, TOptions extends BindingSettings<TRaw>>(
  resolvePlugins: (options: TOptions) => readonly PluginRegistration[],
  preset: boolean,
) {
  let active: Installation<TRaw> | undefined
  let target: GestureTarget | null = null
  let snapshot: unknown[] = []
  let revision = 0

  return {
    current: () => active,
    ref(element: GestureTarget | null) {
      target = element
      active?.ref(element)
    },
    dispose() {
      const previous = active

      revision++
      active = undefined
      snapshot = []
      previous?.dispose()
    },
    update(
      options: TOptions,
      attach: (installation: Installation<TRaw>) => void,
    ) {
      const { settings, snapshot: next } = collectSettings<TRaw>(
        options,
        preset,
      )

      if (
        active
        && next.length === snapshot.length
        && next.every((value, i) => Object.is(value, snapshot[i]))
      ) {
        active.update(options)

        return
      }

      const attempt = ++revision
      const replacement = prepareInstallation<TRaw>(
        options,
        installGesturePlugins(options, resolvePlugins(options), settings),
        attach,
        () => (attempt === revision ? target : null),
      )

      // Plugin code can dispose the binding or install another manager during setup.
      if (attempt !== revision) {
        replacement.dispose()

        return
      }

      const previous = active

      active = replacement
      snapshot = next
      previous?.dispose()
    },
  }
}

/**
 * Share lifecycle and subscription handling across both registration policies.
 * @param resolvePlugins - Resolve registrations only when installing a manager.
 * @param preset - Whether the binding accepts built-in shortcut fields.
 * @returns Stable controls and commit operations.
 */
export function createController<
  TRaw,
  TOptions extends BindingSettings<TRaw>,
  TPlugins extends readonly PluginRegistration[],
  TPreset extends boolean,
  TOnly extends PresetSelection = PresetSelection,
>(
  resolvePlugins: (options: TOptions) => readonly PluginRegistration[],
  preset: TPreset,
): BindingController<TRaw, TOptions, TPlugins, TPreset, TOnly> {
  const installations = createInstallations<TRaw, TOptions>(
    resolvePlugins,
    preset,
  )
  let isDestroyed = false

  function dispose() {
    controls.clear()
    installations.dispose()
  }

  const controls = createControls<
    TRaw,
    BindingPlugins<TPlugins, TPreset, TOnly>
  >(
    installations.current,
    () => {
      isDestroyed = true
      dispose()
    },
    () => isDestroyed,
  )

  return {
    binding: {
      gesture: controls.gesture,
      handlers: createTouchHandlers(controls.gesture),
      ref: element => installations.ref(element),
    },
    update(options) {
      if (!isDestroyed) {
        installations.update(options, installation =>
          controls.attach(installation),
        )
      }
    },
    dispose,
  }
}

/**
 * Keep each listener until cancellation, first delivery for once, or disposal.
 * @param current - Resolve the installation that owns the event.
 * @param isDestroyed - Whether the binding has been permanently destroyed.
 * @returns Typed listeners and lifecycle operations for manager replacement.
 */
function createSubscriptions<
  TRaw,
  TPlugins extends readonly PluginRegistration[],
>(current: () => Installation<TRaw> | undefined, isDestroyed: () => boolean) {
  const subscriptions = new Set<Subscription>()

  function attach(
    installation: Installation<TRaw>,
    subscription: Subscription,
  ) {
    const { name, notify } = subscription

    // A reactive update can temporarily remove the provider.
    if (installation.plugins.some(plugin => plugin.events.includes(name))) {
      installation.stops.set(
        subscription,
        installation.manager.subscribe(name, notify),
      )
    }
  }

  const events: Pick<GestureManager<TPlugins, TRaw>, 'subscribe' | 'once'> = {
    subscribe(name, listener) {
      const subscription = {
        name,
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- The event name selects the listener's payload in the installed tuple.
        notify: listener as (value: unknown) => void,
      }

      if (!isDestroyed()) {
        const active = current()

        if (active) {
          attach(active, subscription)
        }

        subscriptions.add(subscription)
      }

      return () => {
        const stops = current()?.stops

        subscriptions.delete(subscription)
        stops?.get(subscription)?.()
        stops?.delete(subscription)
      }
    },
    once(name, listener) {
      const stop = events.subscribe(name, event => {
        stop()
        listener(event)
      })

      return stop
    },
  }

  return {
    events,
    attach(installation: Installation<TRaw>) {
      for (const subscription of subscriptions) {
        attach(installation, subscription)
      }
    },
    clear: () => subscriptions.clear(),
  }
}

/**
 * Resolve each snapshot against the installation that survived the last update.
 * @param current - Read the committed installation, if mounted.
 * @returns Queries restricted to the binding's plugin tuple.
 */
function createQueries<TRaw, TPlugins extends readonly PluginRegistration[]>(
  current: () => Installation<TRaw> | undefined,
): PluginInspection<TPlugins[number], undefined> {
  // Installations store heterogeneous registrations without their tuple type.
  const inspect = () =>
    current()?.manager as PluginInspection<TPlugins[number]> | undefined

  return {
    getPlugins: () => inspect()?.getPlugins(),
    getDependencyGraph: () => inspect()?.getDependencyGraph(),
    getPluginOptions: name => inspect()?.getPluginOptions(name),
  }
}

/**
 * Forward calls to the committed manager, ignoring late events after unmount.
 * @param current - Resolve the live session after a configuration change.
 * @param destroy - Permanently stop the binding.
 * @param isDestroyed - Whether new registrations should be ignored.
 * @returns Stable session methods that preserve input controls across manager replacements.
 */
function createControls<TRaw, TPlugins extends readonly PluginRegistration[]>(
  current: () => Installation<TRaw> | undefined,
  destroy: () => void,
  isDestroyed: () => boolean,
) {
  const read = () => current()?.manager
  const overrides = new Map<string | undefined, boolean>()

  function setEnabled(name: string | undefined, enabled: boolean) {
    if (isDestroyed()) {
      return
    }

    if (enabled) {
      read()?.enable(name)
    } else {
      read()?.disable(name)
    }

    overrides.set(name, enabled)
  }

  const subscriptions = createSubscriptions<TRaw, TPlugins>(
    current,
    isDestroyed,
  )
  const gesture: GestureBinding<TRaw, TPlugins, false>['gesture'] = {
    get extensions() {
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- The manager stores heterogeneous extensions by registration name.
      return (read()?.extensions ?? {}) as Partial<
        GestureManager<TPlugins, TRaw>['extensions']
      >
    },
    ...subscriptions.events,
    ...createQueries<TRaw, TPlugins>(current),
    feed: input => read()?.feed(input),
    getState: () => read()?.getState(),
    cancel: () => read()?.cancel(),
    reset: () => read()?.reset(),
    disable: name => setEnabled(name, false),
    enable: name => setEnabled(name, true),
    updateOptions: patch => read()?.updateOptions(patch),
    destroy,
  }

  return {
    gesture,
    attach(installation: Installation<TRaw>) {
      // Reactive options can remove a plugin until a later installation.
      for (const [name, enabled] of overrides) {
        if (
          name !== undefined
          && !installation.plugins.some(plugin => plugin.name === name)
        ) {
          continue
        }

        if (enabled) {
          installation.manager.enable(name)
        } else {
          installation.manager.disable(name)
        }
      }

      subscriptions.attach(installation)
    },
    clear: subscriptions.clear,
  }
}
