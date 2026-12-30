import { createManager } from '@one-touch/manager'
import type { GestureManager, PluginRegistration } from '@one-touch/manager'
import type { BuiltinOptions } from '@one-touch/plugin'
import { createLongPress } from './gestures/longPress.ts'
import { createMultiTouch } from './gestures/multiTouch.ts'
import { createPan } from './gestures/pan.ts'
import { createPinch } from './gestures/pinch.ts'
import { createRotate } from './gestures/rotate.ts'
import { createSwipe } from './gestures/swipe.ts'
import { createTap } from './gestures/tap.ts'
import { createTransform } from './gestures/transform.ts'
import { createTwoFingerPan } from './gestures/twoFingerPan.ts'
import type { GestureOptions, PresetPlugins } from './types.ts'

/**
 * Configure the built-in preset in legacy callback order.
 * @param options - Thresholds for registered recognizers.
 * @returns A reusable plugin tuple.
 * @example
 * ```typescript
 * import { createDefaultPlugins } from 'one-touch/recognizers'
 * const plugins = createDefaultPlugins({ pan: { threshold: 5 } })
 * ```
 */
export function createDefaultPlugins(options: Partial<BuiltinOptions> = {}) {
  return [
    createTap({
      ...options.tap,
      doubleTap: options.doubleTap ?? {},
    }),
    createLongPress(options.longPress),
    createPan(options.pan),
    createSwipe(options.swipe),
    createPinch(options.pinch),
    createRotate(options.rotate),
    createTwoFingerPan(options.twoFingerPan),
    createTransform(options.transform),
    createMultiTouch(),
  ] as const
}

/**
 * Append user plugins to the built-in preset in declaration order.
 * @template TRaw - Native event type supplied by the adapter.
 * @template TPlugins - Additional plugin tuple inferred from plugins.
 * @param options - Built-in thresholds, additional plugins and typed callbacks.
 * @returns A manager exposing events and extensions from the complete tuple.
 * @example
 * ```typescript
 * import { INPUT_TYPE } from 'one-touch/core'
 * import { createBasicGesture } from 'one-touch/recognizers'
 * import { definePlugin } from 'one-touch/plugin'
 * const trace = definePlugin({ name: 'trace', events: [], setup: () => ({ onFrame: console.log }) })
 * const gesture = createBasicGesture({ plugins: [trace], onTap: frame => console.log(frame.center) })
 * const point = { id: 0, x: 3, y: 4 }
 * gesture.feed({ type: INPUT_TYPE.start, points: [point], changedPoints: [point], timeStamp: 0 })
 * gesture.feed({ type: INPUT_TYPE.end, points: [], changedPoints: [point], timeStamp: 80 })
 * gesture.destroy()
 * ```
 */
export function createBasicGesture<
  TRaw = unknown,
  const TPlugins extends readonly PluginRegistration[] = readonly [],
>(
  options: GestureOptions<TRaw, TPlugins> & { plugins: TPlugins },
): GestureManager<PresetPlugins<TPlugins>, TRaw>
/**
 * Create the default preset without additional registrations.
 * @param options - Built-in thresholds and callbacks.
 * @returns A manager with the built-in events.
 * @example
 * ```typescript
 * import { createGesture } from 'one-touch'
 * const gesture = createGesture({ onTap: frame => console.log(frame.center) })
 * ```
 */
export function createBasicGesture<TRaw = unknown>(
  options?: GestureOptions<TRaw>,
): GestureManager<PresetPlugins, TRaw>
export function createBasicGesture<TRaw>(
  options: Partial<GestureOptions<TRaw, readonly PluginRegistration[]>> = {},
) {
  const plugins = [
    ...createDefaultPlugins(options),
    ...(options.plugins ?? []),
  ] as const

  return createManager<typeof plugins, TRaw>({
    ...options,
    plugins,
  })
}
