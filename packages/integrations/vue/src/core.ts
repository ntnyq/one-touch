import { createBinding } from '@one-touch/bindings'
import type { UseGestureOptions } from '@one-touch/bindings'
import type { GestureTarget } from '@one-touch/dom'
import type { PluginRegistration } from '@one-touch/manager'
import {
  getCurrentInstance,
  onMounted,
  onScopeDispose,
  toValue,
  watch,
} from 'vue'
import type { MaybeRefOrGetter } from 'vue'
import type { GestureBinding } from './types.ts'

/**
 * Narrow Vue refs without reading browser globals on the server.
 * @param value - Current template ref value.
 * @returns Whether the ref supports the browser binding.
 */
function isTarget(value: unknown): value is GestureTarget {
  return (
    typeof value === 'object'
    && value !== null
    && 'style' in value
    && 'addEventListener' in value
    && 'removeEventListener' in value
  )
}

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
  const controller = createBinding<TRaw, TPlugins>()

  function start() {
    watch(
      () => toValue(options),
      value => controller.update(value ?? {}),
      {
        immediate: true,
        deep: true,
      },
    )

    if (target !== undefined) {
      watch(
        () => toValue(target),
        value => controller.binding.ref(value ?? null),
        {
          immediate: true,
          flush: 'post',
        },
      )
    }
  }

  if (getCurrentInstance()) {
    onMounted(start)
  } else {
    start()
  }

  onScopeDispose(() => {
    controller.dispose()
    controller.binding.ref(null)
  })

  return {
    ...controller.binding,
    ref(value: unknown) {
      controller.binding.ref(isTarget(value) ? value : null)
    },
  }
}
