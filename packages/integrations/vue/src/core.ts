import { createBinding } from '@one-touch/bindings'
import type { PluginRegistration } from '@one-touch/manager'
import { computed, toValue } from 'vue'
import type { MaybeRefOrGetter } from 'vue'
import { useController } from './controller.ts'
import type { GestureBinding, UseGestureOptions } from './types.ts'

/**
 * Own a session in a component or effect scope. A reactive target follows element replacement.
 * @param options - Preset settings and optional target, supplied directly or through a ref or getter.
 * @returns Stable component handlers, session controls and a callback ref.
 * @example
 * ```typescript
 * import { shallowRef } from 'vue'
 * import { useGesture } from 'one-touch/vue'
 * const surface = shallowRef<HTMLElement | null>(null)
 * const { gesture } = useGesture({ target: surface })
 * ```
 */
export function useGesture<
  TRaw = unknown,
  const TPlugins extends readonly PluginRegistration[] = readonly [],
>(
  options: MaybeRefOrGetter<UseGestureOptions<TRaw, TPlugins>>,
): GestureBinding<TRaw, TPlugins>
/**
 * Create a session with the default recognizers and no initial callbacks.
 * @template TRaw - Native event retained on input frames.
 * @returns Session controls, component handlers and a browser callback ref.
 * @example
 * ```typescript
 * import { useGesture } from 'one-touch/vue'
 * const { ref: surface } = useGesture()
 * // Bind the element with <div ref="surface" /> in the template.
 * ```
 */
export function useGesture<TRaw = unknown>(): GestureBinding<TRaw>
/**
 * Keep one binding for the lifetime of the effect scope.
 * @param options - Preset settings or a reactive source of settings.
 * @returns The binding managed by Vue.
 * @example
 * ```typescript
 * import { useGesture } from 'one-touch/vue'
 * const { gesture } = useGesture({ onTap: console.log })
 * gesture.disable()
 * ```
 */
export function useGesture<
  TRaw,
  TPlugins extends readonly PluginRegistration[],
>(options?: MaybeRefOrGetter<UseGestureOptions<TRaw, TPlugins>>) {
  // Share each options getter result between the settings and post-render target watchers.
  const source = computed(() => toValue(options))

  return useController(
    createBinding<TRaw, TPlugins>(),
    () => source.value ?? {},
    options === undefined ? undefined : () => toValue(source.value?.target),
  )
}
