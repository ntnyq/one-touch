import { createBinding } from '@one-touch/bindings'
import type { GestureBinding, UseGestureOptions } from '@one-touch/bindings'
import type { PluginRegistration } from '@one-touch/manager'
import { useController } from './controller.ts'

/**
 * Own one gesture session for the lifetime of a React component.
 * @param options - Thresholds, callbacks, plugins and optional touch-action.
 * @returns A browser ref, component handlers and session controls.
 * @example
 * ```typescript
 * import { useGesture } from 'one-touch/react'
 * function useDrag(){
 *   return useGesture({ onPan: event => console.log(event.movement) })
 * }
 * ```
 */
export function useGesture<
  TRaw = unknown,
  const TPlugins extends readonly PluginRegistration[] = readonly [],
>(options: UseGestureOptions<TRaw, TPlugins>): GestureBinding<TRaw, TPlugins>
/**
 * Create a session with the default recognizers and no initial callbacks.
 * @template TRaw - Native event retained on input frames.
 * @returns Session controls, component handlers and a browser callback ref.
 * @example
 * ```typescript
 * import { useGesture } from 'one-touch/react'
 * function useSurface() {
 *   const { ref } = useGesture()
 *   return ref
 * }
 * ```
 */
export function useGesture<TRaw = unknown>(): GestureBinding<TRaw>
/**
 * Keep one binding for the lifetime of the component.
 * @param options - Current settings and callbacks, defaulting to the built-in preset.
 * @returns The binding managed by React.
 * @example
 * ```typescript
 * import { useGesture } from 'one-touch/react'
 * function useTap() {
 *   return useGesture({ onTap: console.log })
 * }
 * ```
 */
export function useGesture<
  TRaw,
  TPlugins extends readonly PluginRegistration[],
>(options?: UseGestureOptions<TRaw, TPlugins>) {
  return useController(createBinding<TRaw, TPlugins>, options ?? {})
}
