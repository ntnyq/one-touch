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
import type {
  GestureOptions,
  PresetOptions,
  PresetPlugins,
  PresetSelection,
  PresetSettings,
} from './types.ts'

/**
 * Factory order controls dispatch and competition, regardless of selection order.
 * Delay construction until after validating the requested names.
 */
const BUILTIN_FACTORIES = [
  [
    'tap',
    (options: PresetSettings) =>
      createTap({
        ...options.tap,
        ...(options.doubleTap !== undefined && {
          doubleTap: options.doubleTap,
        }),
      }),
  ],
  [
    'longPress',
    (options: PresetSettings) => createLongPress(options.longPress),
  ],
  ['pan', (options: PresetSettings) => createPan(options.pan)],
  ['swipe', (options: PresetSettings) => createSwipe(options.swipe)],
  ['pinch', (options: PresetSettings) => createPinch(options.pinch)],
  ['rotate', (options: PresetSettings) => createRotate(options.rotate)],
  [
    'twoFingerPan',
    (options: PresetSettings) => createTwoFingerPan(options.twoFingerPan),
  ],
  [
    'transform',
    (options: PresetSettings) => createTransform(options.transform),
  ],
  ['multiTouch', createMultiTouch],
] as const

/**
 * Ordered name and constructor pairs shared by runtime and type selection.
 */
export type BuiltinFactories = typeof BUILTIN_FACTORIES

/**
 * Validate the entire selection before running factories, including JavaScript input.
 * @param only - Requested recognizers, or undefined for the complete preset.
 * @returns Membership lookup independent of the caller's ordering.
 */
function selectRecognizers(only: unknown) {
  if (only === undefined) {
    return undefined
  }

  if (!Array.isArray(only)) {
    throw new TypeError('Expected only to be an array of recognizer names')
  }

  const selected = new Set<string>()

  const names: readonly unknown[] = only

  for (const name of names) {
    if (
      typeof name !== 'string'
      || !BUILTIN_FACTORIES.some(([key]) => key === name)
    ) {
      throw new Error(`Unknown preset recognizer: ${String(name)}`)
    }

    if (selected.has(name)) {
      throw new Error(`Duplicate preset recognizer: ${name}`)
    }

    selected.add(name)
  }

  return selected
}

/**
 * Validate the top-level doubleTap shortcut before constructing tap.
 * @param options - Preset settings supplied by the caller.
 * @param selected - Selected recognizers, or undefined for all.
 */
function validateTapSettings(
  options: PresetSettings,
  selected: ReadonlySet<string> | undefined,
) {
  if (options.tap && Object.hasOwn(options.tap, 'doubleTap')) {
    throw new Error('Use the top-level doubleTap preset shortcut')
  }

  if (selected && !selected.has('tap') && options.doubleTap !== undefined) {
    throw new Error('doubleTap requires tap in only')
  }
}

/**
 * Configure selected recognizers in preset order, followed by additional plugins.
 * @template TPlugins - Appended registrations checked against the selected providers.
 * @template TOnly - Built-in names inferred from the only array.
 * @param options - Selection, thresholds and optional additional registrations.
 * @returns Fresh built-ins followed by the original additional plugins.
 * @example
 * ```typescript
 * import { createDefaultPlugins } from 'one-touch/recognizers'
 * const plugins = createDefaultPlugins({ only: ['pan', 'tap'], pan: { threshold: 5 } })
 * ```
 */
export function createDefaultPlugins<
  const TPlugins extends readonly PluginRegistration[] = readonly [],
  const TOnly extends PresetSelection = PresetSelection,
>(
  options: PresetOptions<TOnly> & {
    /**
     * Additional registrations installed after the selected recognizers.
     */
    plugins: CheckedPlugins<
      TPlugins,
      PresetPlugins<readonly [], NoInfer<TOnly>>
    >
  },
): PresetPlugins<TPlugins, TOnly>
/**
 * Create the selected tuple without additional plugins.
 * @template TOnly - Names of built-ins to install.
 * @param options - Optional selection and thresholds.
 * @returns Fresh recognizers in dispatch order.
 * @example
 * ```typescript
 * import { createDefaultPlugins } from 'one-touch/recognizers'
 * const taps = createDefaultPlugins({ only: ['tap'] })
 * ```
 */
export function createDefaultPlugins<
  const TOnly extends PresetSelection = PresetSelection,
>(
  options?: PresetOptions<TOnly> & {
    /**
     * Empty registrations preserve the selected tuple.
     */
    plugins?: readonly []
  },
): PresetPlugins<readonly [], TOnly>
/**
 * Assemble the validated preset without cloning user registrations.
 * @param options - Preset shortcuts and optional manager settings.
 * @returns Registrations in dispatch order.
 * @example
 * ```typescript
 * import { createDefaultPlugins } from 'one-touch/recognizers'
 * const plugins = createDefaultPlugins()
 * ```
 */
export function createDefaultPlugins(
  options: PresetOptions & {
    /**
     * Additional registrations in caller order.
     */
    plugins?: readonly PluginRegistration[]
    /**
     * Overrides reserved for appended plugins.
     */
    options?: object
  } = {},
): readonly PluginRegistration[] {
  const selected = selectRecognizers(options.only)

  validateTapSettings(options, selected)

  const plugins: PluginRegistration[] = []

  for (const [name, create] of BUILTIN_FACTORIES) {
    if (options.options && Object.hasOwn(options.options, name)) {
      throw new Error('Configure built-in recognizers through preset shortcuts')
    }

    if (!selected || selected.has(name)) {
      plugins.push(create(options))
    } else if (Reflect.get(options, name) !== undefined) {
      throw new Error(`Unselected preset recognizer: ${name}`)
    }
  }

  return [...plugins, ...(options.plugins ?? [])]
}

/**
 * Append user plugins to the built-in preset in declaration order.
 * @template TRaw - Native event type supplied by the adapter.
 * @template TPlugins - Additional plugin tuple inferred from plugins.
 * @template TOnly - Built-in names inferred from only.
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
  const TOnly extends PresetSelection = PresetSelection,
>(
  options: GestureOptions<TRaw, TPlugins, TOnly> & {
    /**
     * Additional registrations appended after the built-in recognizers.
     */
    plugins: TPlugins
  },
): GestureManager<PresetPlugins<TPlugins, TOnly>, TRaw>
/**
 * Create the selected preset without additional registrations.
 * @template TOnly - Built-in names inferred from only.
 * @param options - Built-in thresholds and callbacks.
 * @returns A manager exposing events from the selected recognizers.
 * @example
 * ```typescript
 * import { createGesture } from 'one-touch'
 * const gesture = createGesture({ onTap: frame => console.log(frame.center) })
 * ```
 */
export function createBasicGesture<
  TRaw = unknown,
  const TOnly extends PresetSelection = PresetSelection,
>(
  options?: GestureOptions<TRaw, readonly [], TOnly>,
): GestureManager<PresetPlugins<readonly [], TOnly>, TRaw>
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
