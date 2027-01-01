import {
  afterRenderEffect,
  DestroyRef,
  ElementRef,
  inject,
  untracked,
} from '@angular/core'
import { createBinding, createPluginBinding } from '@one-touch/bindings'
import type {
  UseGestureOptions,
  PluginGestureOptions,
  GestureBinding,
} from '@one-touch/bindings'
import type { PluginRegistration } from '@one-touch/manager'

/**
 * Distinguish a signal or factory from a static configuration.
 * @param options - Source supplied by the host.
 * @returns Whether to evaluate the source on render.
 */
function isOptionsFactory<T>(options: T | (() => T)): options is () => T {
  return typeof options === 'function'
}

/**
 * Read signals after browser rendering and keep the session across updates.
 * @param controller - Shared preset or plugin controller.
 * @param options - Static settings or a signal-based options factory.
 * @returns Stable controls for the component or directive host.
 */
function bindGestureToHost<
  TRaw,
  T extends object,
  TPlugins extends readonly PluginRegistration[],
  TPreset extends boolean,
>(
  controller: {
    binding: GestureBinding<TRaw, TPlugins, TPreset>
    update: (value: T) => void
    dispose: () => void
  },
  options: T | (() => T),
) {
  const host = inject<ElementRef<HTMLElement>>(ElementRef)

  inject(DestroyRef).onDestroy(controller.dispose)
  controller.binding.ref(host.nativeElement)

  afterRenderEffect(() => {
    const settings = isOptionsFactory(options) ? options() : options

    // Only the options factory should contribute signal dependencies.
    untracked(() => controller.update(settings))
  })

  return controller.binding
}

/**
 * Bind the preset and optional plugins to an Angular component or directive host.
 * @param options - Current recognizer settings and callbacks or a reactive accessor.
 * @returns Stable binding released when the host is destroyed.
 * @example
 * ```typescript
 * import { injectGesture } from 'one-touch/angular'
 * // Call from a component or directive field initializer.
 * export function injectTapSurface() {
 *   return injectGesture({ onTap: console.log })
 * }
 * ```
 */
export function injectGesture<
  TRaw = unknown,
  const TPlugins extends readonly PluginRegistration[] = readonly [],
>(
  options?:
    | UseGestureOptions<TRaw, TPlugins>
    | (() => UseGestureOptions<TRaw, TPlugins>),
) {
  return bindGestureToHost(createBinding<TRaw, TPlugins>(), options ?? {})
}

/**
 * Bind only the registered plugins to an Angular component or directive host.
 * @param options - Current recognizer settings and callbacks or a reactive accessor.
 * @returns Stable binding released when the host is destroyed.
 * @example
 * ```typescript
 * import { injectPluginGesture } from 'one-touch/angular'
 * import { createTap } from 'one-touch/recognizers'
 * // Call from a component or directive field initializer.
 * export function injectTapSurface() {
 *   return injectPluginGesture({ plugins: [createTap()], onTap: console.log })
 * }
 * ```
 */
export function injectPluginGesture<
  const TPlugins extends readonly PluginRegistration[],
  TRaw = unknown,
>(
  options:
    | PluginGestureOptions<TPlugins, TRaw>
    | (() => PluginGestureOptions<TPlugins, TRaw>),
) {
  return bindGestureToHost(createPluginBinding<TPlugins, TRaw>(), options)
}
