import type {
  CheckedPlugins,
  ManagerOptions,
  PluginRegistration,
} from '@one-touch/manager'
import type { BuiltinOptions } from '@one-touch/plugin'
import type { PAN_INTENT, PHASE_INDEX } from './constants.ts'
import type { BuiltinFactories } from './core.ts'

/**
 * Result of evaluating the pan activation thresholds.
 */
export type PanIntent = (typeof PAN_INTENT)[keyof typeof PAN_INTENT]

/**
 * Index into a recognizer's ordered lifecycle events.
 */
export type PhaseIndex = (typeof PHASE_INDEX)[keyof typeof PHASE_INDEX]

export type {
  MotionEvent,
  PinchEvent,
  RotateEvent,
  TwoFingerPanEvent,
  TransformEvent,
} from '@one-touch/plugin'

/**
 * Names identify factories, so singleTap and doubleTap are selected through tap.
 */
export type PresetSelection = readonly BuiltinFactories[number][0][]

/**
 * Reject repeated literal entries while leaving dynamic arrays to runtime validation.
 */
type UniqueSelection<T extends PresetSelection> = T extends readonly [
  infer Head,
  ...infer Tail extends PresetSelection,
]
  ? Head extends Tail[number]
    ? never
    : UniqueSelection<Tail>
  : unknown

/**
 * Filter the registry in dispatch order and preserve each factory's concrete type.
 */
type SelectPlugins<
  TFactories extends readonly BuiltinFactories[number][],
  TName,
> = TFactories extends readonly [
  infer First extends BuiltinFactories[number],
  ...infer Rest extends readonly BuiltinFactories[number][],
]
  ? First[0] extends TName
    ? readonly [ReturnType<First[1]>, ...SelectPlugins<Rest, TName>]
    : SelectPlugins<Rest, TName>
  : readonly []

/**
 * Registration order shared by both preset factories.
 */
export type PresetPlugins<
  TPlugins extends readonly PluginRegistration[] = readonly [],
  TOnly extends PresetSelection = PresetSelection,
> = readonly [...SelectPlugins<BuiltinFactories, TOnly[number]>, ...TPlugins]

/**
 * Only the top-level preset shortcut may supply the pair window. Reject
 * nested limits even when the caller passes a variable with other tap fields.
 */
export type PresetSettings = Partial<BuiltinOptions> & {
  /**
   * Single-contact tap limits, independent of pair matching.
   */
  tap?: BuiltinOptions['tap'] & { doubleTap?: never }
}

/**
 * Narrow top-level shortcuts to enabled recognizers, including tap's pair window.
 */
export type PresetOptions<TOnly extends PresetSelection = PresetSelection> = {
  /**
   * Built-ins to install in preset order. Omit for all nine or pass [] for none.
   */
  only?: TOnly & UniqueSelection<NoInfer<TOnly>>
} & {
  [K in keyof PresetSettings]?: (
    K extends 'doubleTap' ? 'tap' : K
  ) extends NoInfer<TOnly>[number]
    ? Required<PresetSettings>[K]
    : never
}

/**
 * Preserve top-level thresholds and derive callbacks, overrides and rules from
 * the complete preset. A nonempty extension tuple requires actual registration.
 * @template TRaw - Native event type forwarded by the input adapter.
 * @template TPlugins - Additional plugins appended after the default recognizers.
 * @template TOnly - Selected built-in recognizer names.
 */
export type GestureOptions<
  TRaw = unknown,
  TPlugins extends readonly PluginRegistration[] = readonly [],
  TOnly extends PresetSelection = readonly [...PresetSelection],
> = PresetOptions<TOnly>
  & Omit<
    ManagerOptions<PresetPlugins<TPlugins, NoInfer<TOnly>>, TRaw>,
    'plugins' | 'options'
  > & {
    /**
     * Additional plugin overrides only. Built-in thresholds use preset shortcuts.
     */
    options?: ManagerOptions<NoInfer<TPlugins>, TRaw>['options'] & {
      [Name in Exclude<keyof BuiltinOptions, 'doubleTap'>]?: never
    }
  } & (TPlugins extends readonly []
    ? { plugins?: TPlugins }
    : {
        plugins: CheckedPlugins<
          TPlugins,
          PresetPlugins<readonly [], NoInfer<TOnly>>
        >
      })
