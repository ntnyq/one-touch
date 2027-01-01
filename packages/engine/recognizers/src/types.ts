import type {
  CheckedPlugins,
  ManagerOptions,
  PluginRegistration,
} from '@one-touch/manager'
import type { BuiltinOptions } from '@one-touch/plugin'
import type { PAN_INTENT, PHASE_INDEX } from './constants.ts'
import type { createDefaultPlugins } from './core.ts'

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
 * Registration order shared by both preset factories.
 */
export type PresetPlugins<
  TPlugins extends readonly PluginRegistration[] = readonly [],
> = readonly [...ReturnType<typeof createDefaultPlugins>, ...TPlugins]

/**
 * Only the top-level preset shortcut may supply the pair window. Reject
 * nested limits even when the caller passes a variable with other tap fields.
 */
export type PresetOptions = Partial<BuiltinOptions> & {
  /**
   * Single-contact tap limits, independent of pair matching.
   */
  tap?: BuiltinOptions['tap'] & { doubleTap?: never }
}

/**
 * Preserve top-level thresholds and derive callbacks, overrides and rules from
 * the complete preset. A nonempty extension tuple requires actual registration.
 * @template TRaw - Native event type forwarded by the input adapter.
 * @template TPlugins - Additional plugins appended after the default recognizers.
 */
export type GestureOptions<
  TRaw = unknown,
  TPlugins extends readonly PluginRegistration[] = readonly [],
> = PresetOptions
  & Omit<
    ManagerOptions<PresetPlugins<TPlugins>, TRaw>,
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
    : { plugins: CheckedPlugins<TPlugins, PresetPlugins> })
