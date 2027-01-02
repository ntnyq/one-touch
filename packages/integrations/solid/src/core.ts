import { createBinding, createPluginBinding } from '@one-touch/bindings'
import type {
  UseGestureOptions,
  PluginGestureOptions,
  GestureBinding,
} from '@one-touch/bindings'
import type { PluginRegistration } from '@one-touch/manager'
import { createEffect, onCleanup } from 'solid-js'

/**
 * Distinguish option objects from Solid accessors.
 * @param value - Options source.
 * @returns Whether to read a reactive value.
 */
function isAccessor<T>(value: T | (() => T)): value is () => T {
  return typeof value === 'function'
}

/**
 * Track option accessors inside the effect and dispose only with its owner.
 * @param controller - Stable binding for this component.
 * @param options - Static options or a reactive accessor.
 * @returns Controls and ref shared across effect runs.
 */
function bindGestureToOwner<
  TRaw,
  T extends object,
  TPlugins extends readonly PluginRegistration[],
  TPreset extends boolean,
  TOnly extends NonNullable<UseGestureOptions['only']>,
>(
  controller: {
    binding: GestureBinding<TRaw, TPlugins, TPreset, TOnly>
    update: (value: T) => void
    dispose: () => void
  },
  options: T | (() => T),
) {
  onCleanup(controller.dispose)
  createEffect(() =>
    controller.update(isAccessor(options) ? options() : options),
  )

  return controller.binding
}

/**
 * Bind the preset and optional plugins to a Solid owner.
 * @param options - Current recognizer settings and callbacks or a reactive accessor.
 * @template TOnly - Names selected from the built-in preset.
 * @returns Stable controls and a JSX ref.
 * @example
 * ```typescript
 * import { createGesture } from 'one-touch/solid'
 * const binding = createGesture({ onTap: console.log })
 * ```
 */
export function createGesture<
  TRaw = unknown,
  const TPlugins extends readonly PluginRegistration[] = readonly [],
  const TOnly extends NonNullable<UseGestureOptions['only']> = NonNullable<
    UseGestureOptions['only']
  >,
>(
  options?:
    | UseGestureOptions<TRaw, TPlugins, TOnly>
    | (() => UseGestureOptions<TRaw, TPlugins, TOnly>),
): GestureBinding<TRaw, TPlugins, true, TOnly> {
  return bindGestureToOwner(
    createBinding<TRaw, TPlugins, TOnly>(),
    options ?? {},
  )
}

/**
 * Bind only the registered plugins to a Solid owner.
 * @param options - Current recognizer settings and callbacks or a reactive accessor.
 * @returns Stable controls and a JSX ref.
 * @example
 * ```typescript
 * import { createPluginGesture } from 'one-touch/solid'
 * import { createTap } from 'one-touch/recognizers'
 * const binding = createPluginGesture({ plugins: [createTap()], onTap: console.log })
 * ```
 */
export function createPluginGesture<
  const TPlugins extends readonly PluginRegistration[],
  TRaw = unknown,
>(
  options:
    | PluginGestureOptions<TPlugins, TRaw>
    | (() => PluginGestureOptions<TPlugins, TRaw>),
): GestureBinding<TRaw, TPlugins, false> {
  return bindGestureToOwner(createPluginBinding<TPlugins, TRaw>(), options)
}
