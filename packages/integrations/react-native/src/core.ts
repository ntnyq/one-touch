import type { GestureBinding } from '@one-touch/bindings'
import { createBinding } from '@one-touch/bindings'
import type { PluginRegistration } from '@one-touch/manager'
import type { GestureOptions } from '@one-touch/recognizers'
import { useLayoutEffect, useState } from 'react'
import { createNativeTouchHandlers } from './handlers.ts'
import type { NativeTouchEvent } from './handlers.ts'

/**
 * Bind a preset and optional recognizers to a mounted React Native View.
 * @param options - Recognizers, settings and current callbacks.
 * @returns Stable touch props and session controls, disposed on unmount.
 * @example
 * ```typescript
 * import { useNativeGesture } from 'one-touch/react-native'
 * function useSurface() {
 *   return useNativeGesture({ onTap: frame => console.log(frame.center) }).handlers
 * }
 * ```
 */
export function useNativeGesture<
  const TPlugins extends readonly PluginRegistration[] = readonly [],
>(
  options?: GestureOptions<NativeTouchEvent, TPlugins>,
): {
  /**
   * Session controls for the mounted view.
   */
  gesture: GestureBinding<NativeTouchEvent, TPlugins>['gesture']
  /**
   * Stable View props for the four touch phases.
   */
  handlers: ReturnType<typeof createNativeTouchHandlers<NativeTouchEvent>>
} {
  const [{ controller, binding }] = useState(() => {
    const session = createBinding<NativeTouchEvent, TPlugins>()
    const { gesture } = session.binding

    return {
      controller: session,
      binding: {
        gesture,
        handlers: createNativeTouchHandlers(gesture),
      },
    }
  })

  useLayoutEffect(() => {
    controller.update(
      options
        ? {
            ...options,
            preventClick: false,
          }
        : {},
    )
  })
  useLayoutEffect(() => controller.dispose, [controller])

  return binding
}
