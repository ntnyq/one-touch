import type { GestureFrame } from '@one-touch/core'
import type { PLUGIN_PROTOCOL } from '../constants.ts'
import type { BuiltinEvents } from './events.ts'
import type { AdvancedOptions, BuiltinOptions } from './options.ts'

/**
 * Augment this registry with payloads indexed by public event name.
 */
// oxlint-disable-next-line typescript/no-empty-object-type -- Open registry for module augmentation.
export interface GestureEventMap<TRaw = unknown> extends BuiltinEvents<TRaw> {}

/**
 * Augment with configuration types indexed by plugin name.
 */
export interface GestureOptionsMap extends BuiltinOptions, AdvancedOptions {}

/**
 * Augment with instance capabilities indexed by plugin name.
 */
// oxlint-disable-next-line typescript/no-empty-object-type -- Open registry for module augmentation.
export interface GestureExtensionMap {}

/**
 * Optionally restrict a plugin name to a union of owned event names.
 */
// oxlint-disable-next-line typescript/no-empty-object-type -- Open registry for module augmentation.
export interface GesturePluginMap {}

/**
 * Public event names known to the current compilation.
 */
export type EventName = Extract<keyof GestureEventMap, string>

/**
 * Instance services scoped to the declaring plugin.
 */
export interface PluginContext<
  Name extends string,
  Event extends EventName,
  TRaw,
> {
  /**
   * Manager override or factory defaults for this plugin.
   */
  readonly options: Name extends keyof GestureOptionsMap
    ? GestureOptionsMap[Name] | undefined
    : undefined
  /**
   * Check whether a subscriber or competition needs this event.
   */
  isEventNeeded: (name: Event) => boolean
  /**
   * Dispatch one declared event synchronously.
   */
  emit: <K extends Event>(
    name: K,
    payload: GestureEventMap<TRaw>[NoInfer<K>],
  ) => void
  /**
   * Withdraw before activation for this session. Pass a diagnostic reason for the trace. Outside competition this only reports a failure.
   * @example
   * ```typescript
   * import { defineRecognizer } from 'one-touch/plugin'
   * const edge = defineRecognizer({ name: 'edge', events: ['swipe'],
   *   setup: ({ fail }) => ({ onFrame(frame) { if (frame.isFirst && frame.center.x > 24) fail() } }),
   * })
   * ```
   */
  fail: (reason?: string) => void
  /**
   * Schedule a task in milliseconds and return an idempotent cancellation function.
   */
  schedule: (delayMs: number, run: () => void) => () => void
  /**
   * Share a value by initializer identity within one manager.
   */
  getShared: <TValue>(initialize: () => TValue) => TValue
}

/**
 * Per-manager state returned by setup.
 */
export interface PluginHooks<TRaw> {
  /**
   * Process one accepted input snapshot.
   */
  onFrame: (frame: GestureFrame<TRaw>) => void
  /**
   * Keep matching history when a competition ends on a silent normal release.
   * Scheduled tasks still stop. Explicit failures and manager resets clear state.
   * @default false
   */
  readonly shouldPreserveOnRelease?: boolean
  /**
   * Clear session state while retaining subscriptions.
   */
  reset?(): void
  /**
   * Release all resources even when reset has never run.
   */
  destroy?(): void
}

/**
 * Reusable definition with fresh state for each installation.
 */
export interface GesturePlugin<
  Name extends string,
  Event extends EventName,
> extends PluginDefinition<Name, Event> {
  /**
   * Required manager protocol.
   */
  readonly protocol: typeof PLUGIN_PROTOCOL
}

/**
 * Definition checked before the helper attaches the protocol.
 */
export interface PluginDefinition<
  Name extends string,
  Event extends EventName,
> {
  /**
   * Unique registration and extension key.
   */
  readonly name: Name
  /**
   * Complete set of events this plugin may emit.
   */
  readonly events: readonly Event[]
  /**
   * Optional factory configuration.
   */
  readonly options?: Name extends keyof GestureOptionsMap
    ? GestureOptionsMap[Name]
    : never
  /**
   * Initialize hooks and any declared instance extension.
   */
  setup: (
    context: PluginContext<Name, Event, unknown>,
  ) => PluginHooks<unknown>
    & (Name extends keyof GestureExtensionMap
      ? { extension: GestureExtensionMap[Name] }
      : unknown)
}
