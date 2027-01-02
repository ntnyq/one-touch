import { createPluginBinding } from '@one-touch/bindings'
import type { GestureBinding as SharedBinding } from '@one-touch/bindings'
import type { GestureTarget } from '@one-touch/dom'
import type { PluginRegistration } from '@one-touch/manager'
import {
  computed,
  getCurrentInstance,
  onMounted,
  onScopeDispose,
  toValue,
  watch,
  watchEffect,
} from 'vue'
import type { MaybeRefOrGetter } from 'vue'
import type {
  GestureBinding,
  PluginGestureOptions,
  UseGestureOptions,
} from './types.ts'

/**
 * Narrow Vue refs without reading browser globals on the server.
 * @param value - Current template ref value.
 * @returns Whether the ref supports the browser binding.
 */
function isGestureTarget(value: unknown): value is GestureTarget {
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
 * @param options - Stable plugins, settings, callbacks and an optional reactive target. Pass a value, ref or getter.
 * @returns Component handlers, session controls and browser ref.
 * @example
 * ```typescript
 * import { usePluginGesture } from 'one-touch/vue'
 * import { createTap } from 'one-touch/recognizers'
 * const plugins = [createTap()] as const
 * function useTap(surface: HTMLElement) {
 *   return usePluginGesture({ plugins, target: surface, onTap: event => console.log(event.center) })
 * }
 * ```
 */
export function usePluginGesture<
  const TPlugins extends readonly PluginRegistration[],
  TRaw = unknown,
>(
  options: MaybeRefOrGetter<PluginGestureOptions<TPlugins, TRaw>>,
): GestureBinding<TRaw, TPlugins, false> {
  // Both watchers must read the same result when the options getter creates a new object.
  const source = computed(() => toValue(options))

  return useController(
    createPluginBinding<TPlugins, TRaw>(),
    () => source.value,
    () => toValue(source.value.target),
  )
}

/**
 * Commit settings and dispose the component's controller on unmount.
 * @param controller - Controller owned by this scope.
 * @param options - Current component configuration.
 * @param target - Reactive browser element.
 * @returns Stable surface controls.
 */
export function useController<
  TRaw,
  T,
  TPlugins extends readonly PluginRegistration[],
  TPreset extends boolean,
  TOnly extends NonNullable<UseGestureOptions['only']>,
>(
  controller: {
    binding: SharedBinding<TRaw, TPlugins, TPreset, TOnly>
    update: (options: T) => void
    dispose: () => void
  },
  options: () => T,
  target?: MaybeRefOrGetter<GestureTarget | null | undefined>,
): GestureBinding<TRaw, TPlugins, TPreset, TOnly> {
  /**
   * Track reactive changes to the binding options and target.
   */
  function startBindingWatchers() {
    // Track the fields the binding reads without traversing nested plugin data.
    watchEffect(() => controller.update(options()))

    if (target !== undefined) {
      watch(
        () => toValue(target),
        (value, previous) => {
          // Vue can set a callback ref before mount when no target was supplied.
          if (value !== undefined || previous !== undefined) {
            controller.binding.ref(value ?? null)
          }
        },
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
    onMounted(startBindingWatchers)
  } else {
    startBindingWatchers()
  }

  return {
    ...controller.binding,
    ref(value: unknown) {
      controller.binding.ref(isGestureTarget(value) ? value : null)
    },
  }
}
