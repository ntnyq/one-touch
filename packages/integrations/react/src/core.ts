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
>(options: UseGestureOptions<TRaw, TPlugins>): GestureBinding<TRaw>
export function useGesture<TRaw = unknown>(): GestureBinding<TRaw>
export function useGesture<
  TRaw,
  TPlugins extends readonly PluginRegistration[],
>(options?: UseGestureOptions<TRaw, TPlugins>) {
  return useController(createBinding<TRaw, TPlugins>, options ?? {})
}
