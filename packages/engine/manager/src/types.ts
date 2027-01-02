import type {
  GestureFrame,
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
  PluginMeta,
  PluginDebugValue,
  PluginDependency,
  PLUGIN_PROTOCOL,
} from '@one-touch/plugin'
import type {
  COMPOSITION,
  PHASE,
  OUTCOME,
  REGISTRATION_ERROR,
  RESERVED_OPTIONS,
  TRACE,
} from './constants.ts'
import type { PluginInspection } from './inspection.ts'

/**
 * A registration problem reported before option resolution and plugin setup.
 * Match the stable code rather than the human-readable message.
 */
export interface PluginDiagnostic {
  /**
   * Machine-readable category shared across manager entry points.
   */
  readonly code: (typeof REGISTRATION_ERROR)[keyof typeof REGISTRATION_ERROR]
  /**
   * Explanation of the failed check.
   */
  readonly message: string
  /**
   * Registration or rule member responsible for the problem.
   */
  readonly plugin?: string
  /**
   * Zero-based position in the supplied plugin array, when registered.
   */
  readonly pluginIndex?: number
  /**
   * Conflicting owner or requested dependency.
   */
  readonly relatedPlugin?: string
  /**
   * Zero-based position of the other registration, when present.
   */
  readonly relatedIndex?: number
  /**
   * Conflicting name, event or generated callback key.
   */
  readonly key?: string
  /**
   * Consumer-to-provider names. A cycle repeats its first name at the end.
   */
  readonly path?: readonly string[]
  /**
   * Whether the reported dependency was declared in requires.
   */
  readonly required?: boolean
  /**
   * Zero-based position of the composition rule, when applicable.
   */
  readonly ruleIndex?: number
}

/**
 * Heterogeneous registration boundary. Each definition checks its own context.
 */
export type PluginRegistration = {
  /**
   * Protocol version validated before plugin setup.
   */
  readonly protocol: typeof PLUGIN_PROTOCOL
  /**
   * Unique registration key within this manager.
   */
  readonly name: string
  /**
   * Direct dependencies validated before installation.
   */
  readonly requires?: readonly PluginDependency[]
  /**
   * Optional providers follow the same ordering constraints when present.
   */
  readonly optional?: readonly PluginDependency[]
  /**
   * Event names owned by this registration.
   */
  readonly events: readonly string[]
  /**
   * Initial status or a first-frame check with the plugin's resolved options.
   */
  readonly enabled?:
    | boolean
    | ((frame: GestureFrame, options: never) => boolean)
  /**
   * Additional session filter evaluated after the enabled check.
   */
  readonly apply?: (frame: GestureFrame, options: never) => boolean
  /**
   * Factory settings used before manager overrides.
   */
  readonly options?: unknown
  /**
   * Field defaults enabling shallow option merging.
   */
  readonly defaults?: object | undefined
  /**
   * Optional plugin-specific merge for settings with dependent fields.
   */
  readonly mergeOptions?: (current: never, patch: never) => unknown
  /**
   * Descriptive information supplied by the plugin author.
   */
  readonly meta?: PluginMeta
  /**
   * Convert effective settings into the value consumed by setup.
   */
  readonly resolveOptions?: (options: never) => unknown
  /**
   * Install per-manager hooks after the concrete plugin definition has been checked.
   */
  setup: (context: never) => PluginHooks<unknown> & { extension?: unknown }
}

/**
 * Only installed plugins contribute fields. Keep the plugin tuple as the
 * sole inference source so a supplied option cannot register its own plugin.
 */
type PluginOptions<TPlugins extends readonly PluginRegistration[]> = {
  [
    P in TPlugins[number] as P['name'] extends keyof GestureOptionsMap
      ? P['name']
      : [P['options']] extends [undefined]
        ? never
        : P['name']
  ]?: P['name'] extends keyof GestureOptionsMap
    ? GestureOptionsMap[P['name']]
    : P['options']
}

/**
 * Collect payloads from the declaring plugin while retaining native input
 * specialization for names registered through module augmentation.
 */
type EventPayload<
  P extends PluginRegistration,
  K extends string,
  TRaw,
> = P extends { eventTypes?: infer Events }
  ? K extends keyof Events
    ? Events[K]
    : never
  : K extends P['events'][number]
    ? K extends keyof GestureEventMap<TRaw>
      ? GestureEventMap<TRaw>[K]
      : unknown
    : never

/**
 * Resolve each event from its owner, including multi-event registrations.
 */
export type PluginEvents<P extends PluginRegistration, TRaw = unknown> = {
  [K in P['events'][number]]: EventPayload<P, K, TRaw>
}

/**
 * An erased tuple cannot supply callback names. Avoid a string index signature
 * that would also constrain the core onInput observer.
 */
type PluginCallbacks<
  P extends PluginRegistration,
  TRaw,
> = string extends P['events'][number]
  ? GestureCallbacks<GestureEventMap<TRaw>>
  : GestureCallbacks<PluginEvents<P, TRaw>>

/**
 * Patch only installed registrations. Dynamic names are checked at setup.
 * Empty tuples reject all option keys.
 */
type OptionPatch<TPlugins extends readonly PluginRegistration[]> =
  string extends TPlugins[number]['name']
    ? Record<string, unknown>
    : keyof PluginOptions<TPlugins> extends never
      ? Record<string, never>
      : PluginOptions<TPlugins>

/**
 * Extract literal names from both dependency forms.
 */
type DependencyName<D> = D extends string
  ? D
  : D extends { name: infer Name extends string }
    ? Name
    : never

/**
 * Check each literal dependency against the providers already installed.
 * The runtime also compares object identity for structurally identical plugins.
 */
type DependencyError<
  Edge,
  Earlier extends PluginRegistration,
  Later extends string,
  Seen extends string,
  Name extends string = DependencyName<Edge>,
> = string extends Name
  ? never
  : Name extends Seen
    ? `Duplicate or self dependency: ${Name}`
    : Name extends Earlier['name']
      ? Edge extends string
        ? never
        : Extract<Earlier, { name: Name }> extends Edge
          ? never
          : `Mismatched dependency: ${Name}`
      : Name extends Later
        ? `Missing or out of order dependency: ${Name}`
        : never

/**
 * Required dependencies must be present. Optional ones only fail the order
 * check when the remaining tuple contains their name.
 */
type DependencyErrors<
  Edges,
  Earlier extends PluginRegistration,
  Seen extends string,
  Later extends string = string,
> = Edges extends readonly [infer Edge, ...infer Rest]
  ? | DependencyError<Edge, Earlier, Later, Seen>
    | DependencyErrors<
        Rest,
        Earlier,
        Seen | LiteralName<DependencyName<Edge>>,
        Later
      >
  : never

/**
 * Detect alternative registrations without treating them as simultaneous owners.
 */
type IsUnion<Value, All = Value> = Value extends unknown
  ? [All] extends [Value]
    ? false
    : true
  : never

/**
 * Defer widened names and unions from dynamically selected plugins to setup.
 */
type LiteralName<Name extends string> = string extends Name
  ? never
  : true extends IsUnion<Name>
    ? never
    : Name

/**
 * Keep each declaration distinct until its callback has been checked. Normalized
 * plugins expose an event union, while raw tuples can repeat an identical key.
 */
type CallbackTable<
  Plugin extends PluginRegistration,
  Events extends readonly string[] = Plugin['events'],
> = true extends IsUnion<Plugin> | IsUnion<Events>
  ? never
  : number extends Events['length']
    ? {
        [
          Key in string extends Events[number] ? never : Events[number]
        ]: CallbackName<Key>
      }
    : {
        [Index in Extract<keyof Events, `${number}`>]: CallbackName<
          LiteralName<Events[Index]>
        >
      }

/**
 * Check every callback against reserved keys, earlier registrations and its
 * siblings. Distinct keys such as step and Step both produce onStep.
 */
type CallbackConflicts<Table, Taken> = {
  [Key in keyof Table]: Extract<
    Table[Key],
    Taken | Table[Exclude<keyof Table, Key>]
  >
}[keyof Table]

/**
 * Generated callbacks share a namespace with the core input observer.
 * Plugin settings live in a separate map.
 */
type EventConflicts<
  Plugins extends readonly PluginRegistration[],
  Taken = typeof RESERVED_OPTIONS.onInput,
> = Plugins extends readonly [
  infer Current extends PluginRegistration,
  ...infer Rest extends readonly PluginRegistration[],
]
  ? | CallbackConflicts<CallbackTable<Current>, Taken>
    | EventConflicts<
        Rest,
        Taken | CallbackTable<Current>[keyof CallbackTable<Current>]
      >
  : never

/**
 * Mutually exclusive tuples do not share callback keys. Defer those choices
 * to runtime and report the exact conflicting option for fixed registrations.
 */
type CheckEventOwnership<Plugins extends readonly PluginRegistration[]> =
  true extends IsUnion<Plugins>
    ? unknown
    : [EventConflicts<Plugins>] extends [never]
      ? unknown
      : { eventError: EventConflicts<Plugins> }

/**
 * Walk fixed tuples in registration order. Widened arrays are checked at setup.
 */
type RegistrationErrors<
  Plugins extends readonly PluginRegistration[],
  Earlier extends PluginRegistration = never,
> = Plugins extends readonly [
  infer Current extends PluginRegistration,
  ...infer Rest extends readonly PluginRegistration[],
]
  ? [LiteralName<Current['name']>] extends [never]
    ? never
    : | (Current['name'] extends Earlier['name']
          ? `Duplicate plugin: ${Current['name']}`
          : never)
      | DependencyErrors<Current['requires'], Earlier, Current['name']>
      | DependencyErrors<
          Current['optional'],
          Earlier,
          | Current['name']
          | (string extends DependencyName<
              NonNullable<Current['requires']>[number]
            >
              ? never
              : DependencyName<NonNullable<Current['requires']>[number]>),
          string extends Rest[number]['name'] ? never : Rest[number]['name']
        >
      | RegistrationErrors<Rest, Earlier | Current>
  : never

/**
 * Keep inference anchored to the original tuple even when reporting an error.
 */
type CheckRegistrations<Plugins extends readonly PluginRegistration[]> =
  number extends Plugins['length']
    ? unknown
    : [RegistrationErrors<Plugins>] extends [never]
      ? CheckEventOwnership<Plugins>
      : { dependencyError: RegistrationErrors<Plugins> }

/**
 * Infer only the added registrations while checking dependencies, event ownership
 * and callback names across the complete tuple.
 * @template Plugins - Tuple supplied by the caller.
 * @template Prefix - Providers installed by the preset before the caller's tuple.
 */
export type CheckedPlugins<
  Plugins extends readonly PluginRegistration[],
  Prefix extends readonly PluginRegistration[] = readonly [],
> = Plugins & NoInfer<CheckRegistrations<readonly [...Prefix, ...Plugins]>>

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
  /**
   * Enable lifecycle records with trace by supplying monotonic milliseconds.
   * Omit to skip all timing reads.
   * @returns Current monotonic time in milliseconds.
   * @example
   * ```typescript
   * import { createManager } from 'one-touch/manager'
   * import { createPan } from 'one-touch/recognizers'
   * const manager = createManager({ plugins: [createPan()], trace: console.log, lifecycleNow: () => performance.now() })
   * manager.destroy()
   * ```
   */
  lifecycleNow?: () => number
  /**
   * Ordered registrations that determine the available options, events and extensions.
   * Literal tuples require unique event and callback names and providers before consumers.
   */
  plugins: CheckedPlugins<TPlugins>
  /**
   * Disjoint recognizer groups. Unlisted plugins run in parallel.
   */
  rules?: readonly CompositionRule<NoInfer<TPlugins[number]['name']>>[]
  /**
   * Initial overrides keyed by installed plugin name.
   */
  options?: NoInfer<OptionPatch<TPlugins>>
} & NoInfer<PluginCallbacks<TPlugins[number], TRaw>> & {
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
   * Observe the combined restrictions of enabled plugins, starting immediately.
   * @param listener - Receives the initial snapshot and subsequent changes.
   * @returns Stop observing this manager.
   * @example
   * ```typescript
   * import { createGesture } from 'one-touch'
   * const manager = createGesture({ only: ['tap'] })
   * const stop = manager.observeNativeBehavior(console.log)
   * stop()
   * ```
   */
  observeNativeBehavior(
    listener: (blocked: NonNullable<PluginHooks<TRaw>['blockNative']>) => void,
  ): () => void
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
   * Disable all input or one registered plugin. Changing participation cancels the active session.
   * @param name - Plugin to disable. Omit to disable input for the entire manager.
   * @example
   * ```typescript
   * import { createGesture } from 'one-touch'
   * const manager = createGesture()
   * manager.disable('pan')
   * manager.disable()
   * ```
   */
  disable(name?: TPlugins[number]['name']): void
  /**
   * Resume all input or restore one registered plugin for the next session.
   * @param name - Plugin to enable. Omit to resume global input without changing individual plugin flags.
   * @example
   * ```typescript
   * import { createGesture } from 'one-touch'
   * const manager = createGesture()
   * manager.disable('pan')
   * manager.disable()
   * manager.enable() // Pan remains disabled.
   * manager.enable('pan')
   * ```
   */
  enable(name?: TPlugins[number]['name']): void
  /**
   * Instance capabilities keyed by the names of installed plugins.
   */
  readonly extensions: {
    readonly [
      K in keyof GestureExtensionMap as K extends TPlugins[number]['name']
        ? K
        : never
    ]: GestureExtensionMap[K]
  } & {
    readonly [
      P in TPlugins[number] as P['name'] extends keyof GestureExtensionMap
        ? never
        : ReturnType<P['setup']> extends { extension: unknown }
          ? P['name']
          : never
    ]: ReturnType<P['setup']>['extension']
  }
  /**
   * Remove the listener before its first invocation. Call the returned function to unsubscribe early.
   * @param name - Event declared by an installed plugin.
   * @param listener - Callback removed before receiving its first payload.
   * @returns A function that removes the pending subscription.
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
    listener: (event: PluginEvents<TPlugins[number], TRaw>[NoInfer<K>]) => void,
  ): () => void
  /**
   * Subscribe until explicitly removed or destroyed.
   * @param name - Event declared by an installed plugin.
   * @param listener - Callback invoked for each delivered payload.
   * @returns A function that removes only this registration.
   * @example
   * ```typescript
   * import { createGesture } from 'one-touch'
   * createGesture().subscribe('tap', console.log)
   * ```
   */
  subscribe<K extends TPlugins[number]['events'][number]>(
    name: K,
    listener: (event: PluginEvents<TPlugins[number], TRaw>[NoInfer<K>]) => void,
  ): () => void
} & PluginInspection<TPlugins[number]>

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
   * @returns The current millisecond timestamp used for scheduling.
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
   * @param delayMs - Delay relative to the current logical time in milliseconds.
   * @param run - Callback to invoke when the deadline is reached.
   * @returns A function that cancels the pending callback.
   * @example
   * ```typescript
   * import { createLogicalClock } from '@one-touch/manager'
   * const timer = createLogicalClock()
   * const cancel = timer.clock.schedule(10, () => console.log('ready'))
   * cancel()
   * timer.getPendingCount() // 0
   * ```
   */
  schedule: (delayMs: number, run: () => void) => () => void
}

/**
 * Dispatch metadata in milliseconds, excluding native events and plugin payloads.
 */
export type GestureTrace = {
  /**
   * Logical input or timer deadline in milliseconds.
   */
  readonly timeStamp: number
} & (
  | {
      /**
       * Input accepted before plugin dispatch.
       */
      readonly kind: typeof TRACE.input
      /**
       * Phase of the accepted frame.
       */
      readonly type: InputType
      /**
       * Active contacts remaining after the change.
       */
      readonly contacts: number
      /**
       * Whether this frame begins a new contact sequence.
       */
      readonly isFirst: boolean
    }
  | {
      /**
       * Event released after composition rules have been applied.
       */
      readonly kind: typeof TRACE.event
      /**
       * Name of the emitting registration.
       */
      readonly plugin: string
      /**
       * Public event name without the callback prefix.
       */
      readonly event: string
    }
  | {
      /**
       * Diagnostic emitted independently of recognition and arbitration.
       */
      readonly kind: typeof TRACE.debug
      /**
       * Registration that recorded the measurement.
       */
      readonly plugin: string
      /**
       * Measurement name supplied by the plugin.
       */
      readonly label: string
      /**
       * Scalar value at the current logical time.
       */
      readonly value: PluginDebugValue
    }
  | {
      /**
       * Completed operation, emitted after any nested calls.
       */
      readonly kind: typeof TRACE.lifecycle
      /**
       * Registration name matching getPlugins().
       */
      readonly plugin: string
      /**
       * Hook or cleanup group being measured.
       */
      readonly phase: (typeof PHASE)[keyof typeof PHASE]
      /**
       * Completion status without the thrown value.
       */
      readonly outcome: (typeof OUTCOME)[keyof typeof OUTCOME]
      /**
       * Inclusive elapsed milliseconds, independent of timeStamp.
       */
      readonly durationMs: number
    }
  | {
      /**
       * Recognizer withdrawal or elimination.
       */
      readonly kind: typeof TRACE.failure
      /**
       * Name of the rejected registration.
       */
      readonly plugin: string
      /**
       * Diagnostic supplied by the recognizer or composition rule.
       */
      readonly reason: string
    }
  | {
      /**
       * Session reset or permanent manager disposal.
       */
      readonly kind: typeof TRACE.reset | typeof TRACE.destroy
    }
)
