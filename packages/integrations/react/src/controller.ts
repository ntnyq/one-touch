import { createPluginBinding } from '@one-touch/bindings'
import type {
  GestureBinding,
  PluginGestureOptions,
  UseGestureOptions,
} from '@one-touch/bindings'
import type { PluginRegistration } from '@one-touch/manager'
import { useEffect, useLayoutEffect, useState } from 'react'

/**
 * Commit browser callbacks before paint without requesting layout on the server.
 */
const useCommit = 'document' in globalThis ? useLayoutEffect : useEffect

/**
 * Install only the given recognizers for this component.
 * @param options - Stable plugins and their settings and callbacks.
 * @returns Component handlers, session controls and browser ref.
 * @example
 * ```typescript
 * import { usePluginGesture } from 'one-touch/react'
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
  options: PluginGestureOptions<TPlugins, TRaw>,
): GestureBinding<TRaw, TPlugins, false> {
  return useController(createPluginBinding<TPlugins, TRaw>, options)
}

/**
 * Commit settings and dispose the component's controller on unmount.
 * @param create - Lazy initializer for the component controller.
 * @param options - Current component configuration.
 * @returns Stable surface controls.
 */
export function useController<
  TRaw,
  T,
  TPlugins extends readonly PluginRegistration[],
  TPreset extends boolean,
  TOnly extends NonNullable<UseGestureOptions['only']>,
>(
  create: () => {
    binding: GestureBinding<TRaw, TPlugins, TPreset, TOnly>
    update: (options: T) => void
    dispose: () => void
  },
  options: T,
) {
  const [controller] = useState(create)

  // A failed first update can leave installed plugins awaiting teardown.
  useCommit(() => controller.dispose, [controller])
  useCommit(() => {
    controller.update(options)
  })

  return controller.binding
}
