import { createBinding } from '@one-touch/bindings'
import type { UseGestureOptions } from '@one-touch/bindings'
import type { GestureTarget } from '@one-touch/dom'
import { effectScope, shallowRef, watchEffect } from 'vue'
import type { ObjectDirective } from 'vue'

/**
 * Keep directive instances independent even when elements share one options object.
 */
const bindings = new WeakMap<GestureTarget, ReturnType<typeof mountDirective>>()

/**
 * Track the same settings as the composable and stop observing detached elements.
 * @param element - Surface owned by this directive.
 * @param initial - Options supplied during the first render.
 * @returns Render updates and cleanup for the mounted element.
 */
function mountDirective(element: GestureTarget, initial?: UseGestureOptions) {
  const controller = createBinding()
  const scope = effectScope()
  const source = shallowRef({
    options: initial,
  })

  function dispose() {
    scope.stop()
    controller.dispose()
  }

  try {
    scope.run(() =>
      watchEffect(() => controller.update(source.value.options ?? {})),
    )
    controller.binding.ref(element)
  } catch (error) {
    try {
      dispose()
    } catch {
      // Preserve the original mount failure after releasing installed plugins.
    }

    throw error
  }

  return {
    update(value?: UseGestureOptions) {
      // A render may reuse a plain options object after editing its fields.
      source.value = {
        options: value,
      }
    },
    dispose,
  }
}

/**
 * Bind the default preset to a Vue browser element and release it before removal.
 * @example
 * ```typescript
 * import { vGesture } from 'one-touch/vue'
 * import { createApp } from 'vue'
 * const app = createApp({})
 * app.directive('gesture', vGesture)
 * ```
 */
export const vGesture: ObjectDirective<
  GestureTarget,
  UseGestureOptions | undefined
> = {
  mounted(element, { value }) {
    bindings.set(element, mountDirective(element, value))
  },
  updated(element, { value }) {
    bindings.get(element)?.update(value)
  },
  beforeUnmount(element) {
    const controller = bindings.get(element)

    bindings.delete(element)
    controller?.dispose()
  },
}
