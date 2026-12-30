import type {
  InputType,
  CoreGestureOptions,
  GestureInstance,
} from '@one-touch/core'
import type {
  CallbackName,
  EventName,
  GestureEventMap,
  GestureOptionsMap,
  GestureExtensionMap,
  GestureCallbacks,
  PluginHooks,
  PLUGIN_PROTOCOL,
} from '@one-touch/plugin'
import type {
  COMPOSITION,
  RESERVED_OPTIONS,
  TAP_PLUGIN,
  TRACE,
} from './constants.ts'

/**
 * Heterogeneous registration boundary. Each definition checks its own context.
 */
export type PluginRegistration = {
  readonly protocol: typeof PLUGIN_PROTOCOL
  readonly name: string
  readonly events: readonly EventName[]
  readonly options?: unknown
  setup: (context: never) => PluginHooks<unknown>
}

/**
 * Keys that cannot simultaneously configure a plugin.
 */
type ReservedOption =
  | (typeof RESERVED_OPTIONS)[keyof typeof RESERVED_OPTIONS]
  | CallbackName<EventName>

/**
 * Only installed plugins contribute fields. Keep the plugin tuple as the
 * sole inference source so a supplied option cannot register its own plugin.
 */
type PluginOptions<TPlugins extends readonly PluginRegistration[]> = {
  [
    K in Exclude<keyof GestureOptionsMap, ReservedOption> as K extends NoInfer<
      TPlugins[number]['name']
    >
      ? K
      : never
  ]?: GestureOptionsMap[K]
}

/**
 * Patch registered options, including the matching window owned by tap.
 * Empty tuples reject all option keys.
 */
type OptionPatch<TPlugins extends readonly PluginRegistration[]> =
  keyof PluginOptions<TPlugins> extends never
    ? Record<string, never>
    : PluginOptions<TPlugins>
        & (typeof TAP_PLUGIN extends TPlugins[number]['name']
          ? Partial<Pick<GestureOptionsMap, 'doubleTap'>>
          : unknown)

/**
 * Configure registered plugins alongside the session callbacks.
 */
export type ManagerOptions<
  TPlugins extends readonly PluginRegistration[],
  TRaw,
> = CoreGestureOptions<TRaw> & {
  /**
   * Timer service shared by all plugins. Uses host timers when omitted.
   */
  clock?: GestureClock
  /**
   * Receive dispatch metadata without subscribing to additional gestures.
   */
  trace?: (entry: GestureTrace) => void
  plugins: TPlugins
  /**
   * Disjoint recognizer groups. Unlisted plugins run in parallel.
   */
  rules?: readonly CompositionRule<NoInfer<TPlugins[number]['name']>>[]
} & PluginOptions<TPlugins>
  & GestureCallbacks<GestureEventMap<TRaw>> & {
    [
      K in Exclude<
        EventName,
        NoInfer<TPlugins[number]['events'][number]>
      > as CallbackName<K>
    ]?: never
  }

/**
 * Core session with typed subscriptions and namespaced plugin capabilities.
 */
export type GestureManager<
  TPlugins extends readonly PluginRegistration[],
  TRaw = unknown,
> = Omit<GestureInstance<TRaw>, 'enable' | 'disable'> & {
  /**
   * Shallow-merge changed recognizer settings and cancel pending recognition.
   * @param patch - Registered option fields for the next press.
   * @example
   * ```typescript
   * import { createGesture } from 'one-touch'
   * const gesture = createGesture({ pan: { axis: 'x' } })
   * gesture.updateOptions({ pan: { threshold: 12 } })
   * ```
   */
  updateOptions: (patch: OptionPatch<TPlugins>) => void
  /**
   * Cancel the session and pause all input or disable one registered plugin.
   * @example
   * ```typescript
   * import { createGesture } from 'one-touch'
   * createGesture().disable('pan')
   * ```
   */
  disable(name?: TPlugins[number]['name']): void
  /**
   * Resume all input or restore one registered plugin for the next session.
   * @example
   * ```typescript
   * import { createGesture } from 'one-touch'
   * createGesture().enable('pan')
   * ```
   */
  enable(name?: TPlugins[number]['name']): void
  /**
   * Alias for disable() without a plugin name.
   * @example
   * ```typescript
   * import { createGesture } from 'one-touch'
   * createGesture().pause()
   * ```
   */
  pause(): void
  /**
   * Alias for enable() without a plugin name.
   * @example
   * ```typescript
   * import { createGesture } from 'one-touch'
   * const manager = createGesture()
   * manager.pause()
   * manager.resume()
   * ```
   */
  resume(): void
  readonly extensions: {
    readonly [
      K in keyof GestureExtensionMap as K extends TPlugins[number]['name']
        ? K
        : never
    ]: GestureExtensionMap[K]
  }
  /**
   * Remove the listener before its first invocation. Call the returned function to unsubscribe early.
   * @example
   * ```typescript
   * import { createManager } from 'one-touch/manager'
   * import { createTap } from 'one-touch/recognizers'
   * const stop = createManager({ plugins: [createTap()] }).once('tap', console.log)
   * stop()
   * ```
   */
  once<K extends TPlugins[number]['events'][number]>(
    name: K,
    listener: (event: GestureEventMap<TRaw>[NoInfer<K>]) => void,
  ): () => void
  /**
   * Subscribe until explicitly removed or destroyed.
   * @example
   * ```typescript
   * import { createGesture } from 'one-touch'
   * createGesture().subscribe('tap', console.log)
   * ```
   */
  subscribe<K extends TPlugins[number]['events'][number]>(
    name: K,
    listener: (event: GestureEventMap<TRaw>[NoInfer<K>]) => void,
  ): () => void
}

/**
 * Policy applied to one disjoint group.
 */
type CompositionMode = (typeof COMPOSITION)[keyof typeof COMPOSITION]

/**
 * Names refer to plugins, including plugins that own several events.
 */
export interface CompositionRule<Name extends string = string> {
  /**
   * Conflict resolution strategy.
   */
  readonly mode: CompositionMode
  /**
   * Priority or activation order, highest priority first.
   */
  readonly names: readonly [Name, Name, ...Name[]]
}

/**
 * Logical clock supplied by a replay driver.
 */
export interface GestureClock {
  /**
   * Current logical time in milliseconds.
   * @example
   * ```typescript
   * import { createLogicalClock } from '@one-touch/manager'
   * const { clock } = createLogicalClock()
   * clock.getTime() // 0
   * ```
   */
  getTime: () => number
  /**
   * Defer a task until after dispatch and return an idempotent cancellation function.
   */
  schedule: (delayMs: number, run: () => void) => () => void
}

/**
 * Dispatch metadata in milliseconds, excluding native events and plugin payloads.
 */
export type GestureTrace = { readonly timeStamp: number } & (
  | {
      readonly kind: typeof TRACE.input
      readonly type: InputType
      readonly contacts: number
      readonly isFirst: boolean
    }
  | {
      readonly kind: typeof TRACE.event
      readonly plugin: string
      readonly event: string
    }
  | {
      readonly kind: typeof TRACE.failure
      readonly plugin: string
      readonly reason: string
    }
  | { readonly kind: typeof TRACE.reset | typeof TRACE.destroy }
)
