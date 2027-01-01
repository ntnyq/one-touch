import type { GestureInstance } from '@one-touch/core'
import { createManager } from '@one-touch/manager'
import type {
  CheckedPlugins,
  GestureManager,
  PluginRegistration,
} from '@one-touch/manager'
import { createPan } from './gestures/movement/pan.ts'
import { createSwipe } from './gestures/movement/swipe.ts'
import { createTwoFingerPan } from './gestures/movement/twoFingerPan.ts'
import { createMultiTouch } from './gestures/multiTouch.ts'
import { createLongPress } from './gestures/press/longPress.ts'
import { createTap } from './gestures/press/tap.ts'
import { createPinch } from './gestures/transform/pinch.ts'
import { createRotate } from './gestures/transform/rotate.ts'
import { createTransform } from './gestures/transform/transform.ts'
import type { GestureOptions, PresetOptions, PresetPlugins } from './types.ts'

/**
 * Construct fresh recognizers for each installation.
 * @param options - Preset thresholds.
 * @returns Built-in registrations in dispatch order.
 */
function createBuiltinPlugins(options: PresetOptions) {
  if (options.tap && Object.hasOwn(options.tap, 'doubleTap')) {
    throw new Error('Use the top-level doubleTap preset shortcut')
  }

  return [
    createTap({
      ...options.tap,
      ...(options.doubleTap !== undefined && {
        doubleTap: options.doubleTap,
      }),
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
 * Configure the built-in preset in legacy callback order.
 * @param options - Thresholds and ordered plugins appended after the built-ins.
 * @returns A reusable plugin tuple.
 * @example
 * ```typescript
 * import { createDefaultPlugins } from 'one-touch/recognizers'
 * const plugins = createDefaultPlugins({ pan: { threshold: 5 } })
 * ```
 */
export function createDefaultPlugins<
  const TPlugins extends readonly PluginRegistration[],
>(
  options: PresetOptions & {
    /**
     * Additional registrations checked against the built-in recognizers.
     */
    plugins: CheckedPlugins<TPlugins, ReturnType<typeof createBuiltinPlugins>>
  },
): readonly [...ReturnType<typeof createBuiltinPlugins>, ...TPlugins]
/**
 * Create just the built-in tuple when no plugins are supplied.
 * @param options - Built-in thresholds.
 * @returns Fresh recognizers in dispatch order.
 * @example
 * ```typescript
 * import { createDefaultPlugins } from 'one-touch/recognizers'
 * const defaults = createDefaultPlugins()
 * ```
 */
export function createDefaultPlugins(
  options?: PresetOptions & {
    /**
     * An explicitly empty tuple preserves the default registration type.
     */
    plugins?: readonly []
  },
): ReturnType<typeof createBuiltinPlugins>
/**
 * Keep custom plugin identities intact when composing the registration list.
 * @param options - Thresholds and optional registrations in dispatch order.
 * @returns Built-in recognizers followed by the supplied plugins.
 * @example
 * ```typescript
 * import { createDefaultPlugins, createMultiTap } from 'one-touch/recognizers'
 * const plugins = createDefaultPlugins({ plugins: [createMultiTap()] })
 * ```
 */
export function createDefaultPlugins(
  options: PresetOptions & {
    /**
     * Registrations appended without sorting or cloning.
     */
    plugins?: readonly PluginRegistration[]
    /**
     * Additional settings supplied by a preset manager or framework binding.
     */
    options?: object
  } = {},
) {
  const builtins = createBuiltinPlugins(options)
  const settings = options.options

  if (
    settings
    && builtins.some(plugin => Object.hasOwn(settings, plugin.name))
  ) {
    throw new Error('Configure built-in recognizers through preset shortcuts')
  }

  return [...builtins, ...(options.plugins ?? [])] as const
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
  options: GestureOptions<TRaw, TPlugins> & {
    /**
     * Additional registrations appended after the built-in recognizers.
     */
    plugins: TPlugins
  },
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
/**
 * Install the preset before any additional plugins so dispatch follows registration order.
 * @param options - Recognizer settings, callbacks and optional extra plugins.
 * @returns A manager for the combined registrations.
 * @example
 * ```typescript
 * import { createBasicGesture } from '@one-touch/recognizers'
 * const gesture = createBasicGesture()
 * gesture.destroy()
 * ```
 */
export function createBasicGesture<TRaw>(
  options: Partial<GestureOptions<TRaw, readonly PluginRegistration[]>> = {},
): GestureInstance<TRaw> {
  const plugins = createDefaultPlugins({
    ...options,
    plugins: options.plugins ?? [],
  })

  return createManager<typeof plugins, TRaw>({
    ...options,
    plugins,
  })
}
