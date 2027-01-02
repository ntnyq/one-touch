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
 * @template TOnly - Names selected from the built-in preset.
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
  const TOnly extends NonNullable<GestureOptions['only']> = NonNullable<
    GestureOptions['only']
  >,
>(
  options?: GestureOptions<NativeTouchEvent, TPlugins, TOnly>,
): {
  /**
   * Session controls for the mounted view.
   */
  gesture: GestureBinding<NativeTouchEvent, TPlugins, true, TOnly>['gesture']
  /**
   * Stable View props for the four touch phases.
   */
  handlers: ReturnType<typeof createNativeTouchHandlers<NativeTouchEvent>>
} {
  const [{ controller, binding }] = useState(() => {
    const session = createBinding<NativeTouchEvent, TPlugins, TOnly>()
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
