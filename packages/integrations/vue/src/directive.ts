import { createBinding } from '@one-touch/bindings'
import type { UseGestureOptions } from '@one-touch/bindings'
import type { GestureTarget } from '@one-touch/dom'
import type { ObjectDirective } from 'vue'

/**
 * Keep directive instances independent even when elements share one options object.
 */
const bindings = new WeakMap<
  GestureTarget,
  ReturnType<typeof createBinding<unknown, readonly []>>
>()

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
  deep: true,
  mounted(element, { value }) {
    const controller = createBinding()

    controller.update(value ?? {})
    controller.binding.ref(element)
    bindings.set(element, controller)
  },
  updated(element, { value }) {
    bindings.get(element)?.update(value ?? {})
  },
  beforeUnmount(element) {
    bindings.get(element)?.dispose()
    bindings.delete(element)
  },
}
