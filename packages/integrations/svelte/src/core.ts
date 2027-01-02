import { createBinding, createPluginBinding } from '@one-touch/bindings'
import type {
  GestureBinding,
  UseGestureOptions,
  PluginGestureOptions,
} from '@one-touch/bindings'
import type { GestureTarget } from '@one-touch/dom'
import type { PluginRegistration } from '@one-touch/manager'

/**
 * Install a separate action per node and release partially installed listeners on error.
 * @param node - Mounted Svelte element.
 * @param controller - Session owned by this action.
 * @param options - Initial settings.
 * @returns Svelte update and destruction hooks.
 */
function mountGestureAction<T, TGesture>(
  node: GestureTarget,
  controller: {
    binding: { gesture: TGesture; ref: (node: GestureTarget) => void }
    update: (value: T) => void
    dispose: () => void
  },
  options: T,
) {
  try {
    controller.update(options)
    controller.binding.ref(node)
  } catch (error) {
    controller.dispose()

    throw error
  }

  return {
    gesture: controller.binding.gesture,
    update: controller.update,
    destroy: controller.dispose,
  }
}

/**
 * Bind the preset and optional plugins to a Svelte element.
 * @param node - Element supplied by the action.
 * @param options - Current recognizer settings and callbacks.
 * @template TOnly - Names selected from the built-in preset.
 * @returns Gesture controls and action hooks for updates and unmount.
 * @example
 * ```typescript
 * import { gesture } from 'one-touch/svelte'
 * const binding = gesture(document.body, { onTap: console.log })
 * ```
 */
export function gesture<
  TRaw = unknown,
  const TPlugins extends readonly PluginRegistration[] = readonly [],
  const TOnly extends NonNullable<UseGestureOptions['only']> = NonNullable<
    UseGestureOptions['only']
  >,
>(
  node: GestureTarget,
  options?: UseGestureOptions<TRaw, TPlugins, TOnly>,
): {
  /**
   * Session controls, plugin subscriptions and current extensions.
   */
  gesture: GestureBinding<TRaw, TPlugins, true, TOnly>['gesture']
  /**
   * Apply new options to the mounted element.
   * @param value - Current recognizer settings and callbacks.
   * @example
   * ```typescript
   * import { gesture } from 'one-touch/svelte'
   * const action = gesture(document.body)
   * action.update({ onTap: console.log })
   * ```
   */
  update(value?: UseGestureOptions<TRaw, TPlugins, TOnly>): void
  /**
   * Detach listeners and release the action’s current manager.
   * @example
   * ```typescript
   * import { gesture } from 'one-touch/svelte'
   * const action = gesture(document.body)
   * action.destroy()
   * ```
   */
  destroy: () => void
} {
  const action = mountGestureAction(
    node,
    createBinding<TRaw, TPlugins, TOnly>(),
    options ?? {},
  )

  return {
    ...action,
    update(value) {
      return action.update(value ?? {})
    },
  }
}

/**
 * Bind only the registered plugins to a Svelte element.
 * @param node - Element supplied by the action.
 * @param options - Current recognizer settings and callbacks.
 * @returns Gesture controls and action hooks for updates and unmount.
 * @example
 * ```typescript
 * import { pluginGesture } from 'one-touch/svelte'
 * import { createTap } from 'one-touch/recognizers'
 * const binding = pluginGesture(document.body, { plugins: [createTap()], onTap: console.log })
 * ```
 */
export function pluginGesture<
  const TPlugins extends readonly PluginRegistration[],
  TRaw = unknown,
>(
  node: GestureTarget,
  options: PluginGestureOptions<TPlugins, TRaw>,
): {
  /**
   * Session controls, plugin subscriptions and current extensions.
   */
  gesture: GestureBinding<TRaw, TPlugins, false>['gesture']
  /**
   * Apply new options to the mounted element.
   * @param value - Current recognizer settings and callbacks.
   * @example
   * ```typescript
   * import { pluginGesture } from 'one-touch/svelte'
   * import { createTap } from 'one-touch/recognizers'
   * const plugins = [createTap()] as const
   * const action = pluginGesture(document.body, { plugins })
   * action.update({ plugins, onTap: console.log })
   * ```
   */
  update: (value: PluginGestureOptions<TPlugins, TRaw>) => void
  /**
   * Detach listeners and release the action’s current manager.
   * @example
   * ```typescript
   * import { pluginGesture } from 'one-touch/svelte'
   * import { createTap } from 'one-touch/recognizers'
   * const plugins = [createTap()] as const
   * const action = pluginGesture(document.body, { plugins })
   * action.destroy()
   * ```
   */
  destroy: () => void
} {
  return mountGestureAction(
    node,
    createPluginBinding<TPlugins, TRaw>(),
    options,
  )
}
