import type { ManagerOptions, PluginRegistration } from '@one-touch/manager'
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
 * Preserve top-level thresholds and derive callbacks, overrides and rules from
 * the complete preset. A nonempty extension tuple requires actual registration.
 * @template TRaw - Native event type forwarded by the input adapter.
 * @template TPlugins - Additional plugins appended after the default recognizers.
 */
export type GestureOptions<
  TRaw = unknown,
  TPlugins extends readonly PluginRegistration[] = readonly [],
> = Partial<BuiltinOptions>
  & Omit<ManagerOptions<PresetPlugins<TPlugins>, TRaw>, 'plugins'>
  & (TPlugins extends readonly []
    ? { plugins?: TPlugins }
    : { plugins: TPlugins })
