import { createBinding } from '@one-touch/bindings'
import type { UseGestureOptions } from '@one-touch/bindings'
import type { GestureTarget } from '@one-touch/dom'
import type { PluginRegistration } from '@one-touch/manager'
import { toValue } from 'vue'
import type { MaybeRefOrGetter } from 'vue'
import { useController } from './controller.ts'
import type { GestureBinding } from './types.ts'

/**
 * Own a session in a component or effect scope. A reactive target follows element replacement.
 * @param options - Preset settings, a ref or a getter for current callbacks.
 * @param target - Optional browser element, template ref or getter.
 * @returns Stable component handlers, session controls and a callback ref.
 * @example
 * ```typescript
 * import { shallowRef } from 'vue'
 * import { useGesture } from 'one-touch/vue'
 * const surface = shallowRef<HTMLElement | null>(null)
 * const { gesture } = useGesture({ onTap: frame => console.log(frame.center) }, surface)
 * ```
 */
export function useGesture<
  TRaw = unknown,
  const TPlugins extends readonly PluginRegistration[] = readonly [],
>(
  options: MaybeRefOrGetter<UseGestureOptions<TRaw, TPlugins>>,
  target?: MaybeRefOrGetter<GestureTarget | null | undefined>,
): GestureBinding<TRaw>
export function useGesture<TRaw = unknown>(): GestureBinding<TRaw>
export function useGesture<
  TRaw,
  TPlugins extends readonly PluginRegistration[],
>(
  options?: MaybeRefOrGetter<UseGestureOptions<TRaw, TPlugins>>,
  target?: MaybeRefOrGetter<GestureTarget | null | undefined>,
) {
  return useController(
    createBinding<TRaw, TPlugins>(),
    () => toValue(options) ?? {},
    target,
  )
}
