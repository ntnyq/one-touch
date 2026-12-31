import type { GestureInstance } from '@one-touch/core'
import { bindGesture } from '@one-touch/dom'
import type { GestureTarget } from '@one-touch/dom'
import { createManager } from '@one-touch/manager'
import type { PluginRegistration } from '@one-touch/manager'
import { createTouchHandlers } from '@one-touch/miniprogram'
import { CALLBACK_PREFIX } from '@one-touch/plugin'
import { getPluginOptions, collectSettings } from './settings.ts'
import type {
  GestureBinding,
  BindingSettings,
  PluginGestureOptions,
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
 * Install the selected plugins without capturing render-time callbacks. Replace only
 * subscriptions on updates to preserve contacts and outstanding timers.
 * @param options - Configuration for a new session.
 * @param plugins - Ordered registrations for this installation.
 * @returns Session and callback updater.
 */
function install<TRaw>(
  options: BindingSettings<TRaw>,
  plugins: readonly PluginRegistration[],
) {
  let current = options
  const manager = createManager<typeof plugins, TRaw>({
    ...getPluginOptions(options, plugins),
    plugins,
    ...(options.mapPoint && {
      mapPoint: options.mapPoint,
    }),
    ...(options.clock && {
      clock: options.clock,
    }),
    ...(options.trace && {
      trace: entry => current.trace?.(entry),
    }),
    ...(options.rules && {
      rules: options.rules,
    }),
    onInput: frame => current.onInput?.(frame),
  })
  const subscriptions = new Map<
    string,
    { callback: (payload: unknown) => void; stop: () => void }
  >()

  function update(next: BindingSettings<TRaw>) {
    current = next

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

  return {
    manager,
    update,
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
>() {
  return createController<TRaw, PluginGestureOptions<TPlugins, TRaw>>(
    options => options.plugins,
  )
}

/**
 * Lifecycle returned by both binding factories. Preserve member documentation
 * in declarations generated across module boundaries.
 */
export interface BindingController<TRaw, TOptions> {
  /**
   * Stable gesture controls, mini program handlers and browser ref.
   */
  binding: GestureBinding<TRaw>
  /**
   * Install or refresh the manager after a component commit.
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
 * Share lifecycle and subscription handling across both registration policies.
 * @param resolvePlugins - Resolve registrations only when installing a manager.
 * @returns Stable controls and commit operations.
 */
export function createController<TRaw, TOptions extends BindingSettings<TRaw>>(
  resolvePlugins: (options: TOptions) => readonly PluginRegistration[],
): BindingController<TRaw, TOptions> {
  let active: ReturnType<typeof install<TRaw>> | undefined
  let snapshot: unknown[] = []
  const browser = createBrowserTarget<TRaw>()
  let isDestroyed = false

  function dispose() {
    const previous = active

    active = undefined

    try {
      browser.clear()
    } catch (error) {
      try {
        previous?.manager.destroy()
      } catch {
        // Keep the first detach failure observable.
      }

      throw error
    }

    previous?.manager.destroy()
  }

  function update(options: TOptions) {
    if (isDestroyed) {
      return
    }

    const next = collectSettings<TRaw>(options)

    if (
      next.length !== snapshot.length
      || next.some((value, i) => !Object.is(value, snapshot[i]))
    ) {
      dispose()
    }

    snapshot = next

    if (!active) {
      active = install<TRaw>(options, resolvePlugins(options))

      if (isDisabled()) {
        active.manager.disable()
      }
    }

    active.update(options)

    browser.update(active.manager, options.touchAction)
  }

  function destroy() {
    isDestroyed = true
    dispose()
  }

  const read = () => active?.manager
  const { gesture, isDisabled } = createControls<TRaw>(read, destroy)
  const binding: GestureBinding<TRaw> = {
    gesture,
    handlers: createTouchHandlers(gesture),
    ref: browser.ref,
  }

  return {
    binding,
    update,
    dispose,
  }
}

/**
 * Forward calls to the committed manager, ignoring late events after unmount.
 * @param read - Resolve the live session after a configuration change.
 * @param destroy - Permanently stop the binding.
 * @returns Stable session methods and pause state for replacement managers.
 */
function createControls<TRaw>(
  read: () => GestureInstance<TRaw> | undefined,
  destroy: () => void,
) {
  let isDisabled = false
  const gesture: GestureInstance<TRaw> = {
    feed: input => read()?.feed(input),
    getState: () => read()?.getState(),
    cancel: () => read()?.cancel(),
    reset: () => read()?.reset(),
    disable() {
      isDisabled = true
      read()?.disable()
    },
    enable() {
      isDisabled = false
      read()?.enable()
    },
    destroy,
  }

  return {
    gesture,
    isDisabled: () => isDisabled,
  }
}

/**
 * Bind after both a committed manager and an element exist, in either order.
 * @returns Ref and lifecycle methods for one target.
 */
function createBrowserTarget<TRaw>() {
  let target: GestureTarget | null = null
  let currentTouchAction: string | undefined
  let session: GestureInstance<TRaw> | undefined
  let detach: (() => void) | undefined

  function attach() {
    if (!session || !target || detach) {
      return
    }

    detach = bindGesture(
      target,
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- The caller selects the native event type for the bound platform.
      session as GestureInstance,
      currentTouchAction === undefined
        ? {}
        : {
            touchAction: currentTouchAction,
          },
    )
  }

  function clear() {
    const unbind = detach

    detach = undefined
    session = undefined
    unbind?.()
  }

  function ref(element: GestureTarget | null) {
    if (target === element) {
      attach()

      return
    }

    const unbind = detach

    detach = undefined
    target = element
    unbind?.()
    attach()
  }

  function update(
    manager: GestureInstance<TRaw>,
    touchAction: string | undefined,
  ) {
    if (currentTouchAction !== touchAction) {
      clear()
    }

    currentTouchAction = touchAction
    session = manager
    attach()
  }

  return {
    ref,
    clear,
    update,
  }
}
