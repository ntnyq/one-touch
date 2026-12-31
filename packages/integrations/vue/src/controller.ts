import { createPluginBinding } from '@one-touch/bindings'
import type {
  GestureBinding as SharedBinding,
  PluginGestureOptions,
} from '@one-touch/bindings'
import type { GestureTarget } from '@one-touch/dom'
import type { PluginRegistration } from '@one-touch/manager'
import {
  getCurrentInstance,
  onMounted,
  onScopeDispose,
  toValue,
  watch,
  watchEffect,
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
 * Install only the given recognizers for this component.
 * @param options - Stable plugins and their settings and callbacks.
 * @param target - Reactive browser element to bind.
 * @returns Component handlers, session controls and browser ref.
 * @example
 * ```typescript
 * import { usePluginGesture } from 'one-touch/vue'
 * import { createTap } from 'one-touch/recognizers'
 * const plugins = [createTap()] as const
 * function useTap() {
 *   return usePluginGesture({ plugins, onTap: event => console.log(event.center) })
 * }
 * ```
 */
export function usePluginGesture<
  const TPlugins extends readonly PluginRegistration[],
  TRaw = unknown,
>(
  options: MaybeRefOrGetter<PluginGestureOptions<TPlugins, TRaw>>,
  target?: MaybeRefOrGetter<GestureTarget | null | undefined>,
): GestureBinding<TRaw> {
  return useController(
    createPluginBinding<TPlugins, TRaw>(),
    () => toValue(options),
    target,
  )
}

/**
 * Commit settings and dispose the component's controller on unmount.
 * @param options - Current component configuration.
 * @param controller - Controller owned by this scope.
 * @param target - Reactive browser element.
 * @returns Stable surface controls.
 */
export function useController<TRaw, T>(
  controller: {
    binding: SharedBinding<TRaw>
    update: (options: T) => void
    dispose: () => void
  },
  options: () => T,
  target?: MaybeRefOrGetter<GestureTarget | null | undefined>,
) {
  function start() {
    // Track the fields the binding reads without traversing nested plugin data.
    watchEffect(() => controller.update(options()))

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

  onScopeDispose(() => {
    try {
      controller.dispose()
    } finally {
      controller.binding.ref(null)
    }
  })

  if (getCurrentInstance()) {
    onMounted(start)
  } else {
    start()
  }

  return {
    ...controller.binding,
    ref(value: unknown) {
      controller.binding.ref(isTarget(value) ? value : null)
    },
  }
}
