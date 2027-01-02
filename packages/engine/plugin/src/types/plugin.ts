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
export interface GestureOptionsMap
  extends Omit<BuiltinOptions, 'doubleTap'>, AdvancedOptions {
  /**
   * Pair matching belongs to the recognizer that retains the previous release.
   */
  tap: BuiltinOptions['tap'] & Partial<Pick<BuiltinOptions, 'doubleTap'>>
}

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
 * Descriptive information for documentation and diagnostics.
 */
export interface PluginMeta {
  /**
   * Purpose of the registration.
   */
  readonly description?: string
  /**
   * Plugin release version, independent of the manager protocol.
   */
  readonly version?: string
  /**
   * Categories for grouping related plugins.
   */
  readonly tags?: readonly string[]
}

/**
 * Settings supplied by the factory or manager before defaulting.
 */
export type PluginOptions<
  Name extends string,
  Defaults = undefined,
  Factory = never,
> = Name extends keyof GestureOptionsMap
  ? GestureOptionsMap[Name]
  : Defaults extends object
    ? Partial<Defaults>
        & ([Factory] extends [never] ? unknown : Partial<Factory>)
    : Factory

/**
 * Allow defaults for a subset of the registered settings.
 */
export type PluginDefaults<Name extends string> =
  Name extends keyof GestureOptionsMap
    ? Partial<NonNullable<PluginOptions<Name>>> & object
    : object

/**
 * Only fields with concrete defaults are guaranteed during installation.
 */
export type MergedOptions<
  Name extends string,
  Defaults,
  Options = PluginOptions<Name, Defaults>,
> = Defaults extends object
  ? NonNullable<Options>
      & Required<
        Pick<
          NonNullable<Options>,
          {
            [K in keyof Defaults]-?: undefined extends Defaults[K] ? never : K
          }[keyof Defaults]
            & keyof NonNullable<Options>
        >
      >
  : Options | undefined

/**
 * Reference a registration for local inference or a name for registry-based plugins.
 */
export type PluginDependency =
  | string
  | {
      /**
       * Registration key checked before setup.
       */
      readonly name: string
      /**
       * Events available to dependent plugins.
       */
      readonly events: readonly string[]
      /**
       * Factory whose return type carries the instance extension.
       */
      setup: (context: never) => unknown
    }

/**
 * Presets construct these providers internally, so consumers access them by name.
 */
type NamedExtensions = GestureExtensionMap & {
  /**
   * Pending single-tap confirmation.
   */
  tap: {
    /**
     * Whether the double-tap window is still open.
     */
    hasPendingTap: () => boolean
  }
  /**
   * Pending stationary hold.
   */
  longPress: {
    /**
     * Whether a long-press timer is active.
     */
    isPending: () => boolean
  }
}

/**
 * Index guaranteed capabilities by dependency name.
 */
type DependencyExtensions<D extends PluginDependency> = {
  [
    P in D as P extends string
      ? P & keyof NamedExtensions
      : P extends {
            name: infer Name extends string
            setup: (context: never) => { extension: unknown }
          }
        ? Name
        : never
  ]: P extends keyof NamedExtensions
    ? NamedExtensions[P]
    : P extends { setup: (context: never) => { extension: infer Value } }
      ? Value
      : never
}

/**
 * Named dependencies use registered ownership or a matching event name.
 */
type DependencyEvent<D extends PluginDependency> = D extends string
  ? D extends keyof GesturePluginMap
    ? GesturePluginMap[D] & EventName
    : D extends 'tap'
      ? 'tap' | 'singleTap' | 'doubleTap'
      : | (D & EventName)
        | Extract<keyof BuiltinEvents, `${D}${'Start' | 'End' | 'Cancel'}`>
  : D extends { events: readonly (infer K extends string)[] }
    ? K
    : never

/**
 * Distribute over providers to preserve each event's local payload.
 */
type DependencyPayload<
  D extends PluginDependency,
  K extends string,
  TRaw,
> = D extends PluginDependency
  ? K extends DependencyEvent<D>
    ? D extends { eventTypes?: infer Events }
      ? Events[K & keyof Events]
      : GestureEventMap<TRaw>[K & EventName]
    : never
  : never

/**
 * A diagnostic value that cannot retain a frame, native event or plugin instance.
 */
export type PluginDebugValue = string | number | boolean | null

/**
 * Instance services scoped to the declaring plugin.
 */
export interface PluginContext<
  Name extends string,
  Event extends string,
  TRaw,
  Options = PluginOptions<Name> | undefined,
  Events = GestureEventMap<TRaw>,
  Requires extends readonly PluginDependency[] = readonly [],
  Optional extends readonly PluginDependency[] = readonly [],
> {
  /**
   * Read a capability from an earlier registration in this manager.
   * @param name - Direct dependency exposing an extension.
   * @returns The installed extension or undefined for an absent optional provider.
   * @example
   * ```typescript
   * import { definePlugin } from 'one-touch/plugin'
   * import { createTap } from 'one-touch/recognizers'
   * const tap = createTap()
   * const watcher = definePlugin({ name: 'watcher', events: [], requires: [tap],
   *   setup({ getExtension }) {
   *     const state = getExtension('tap')
   *     return { onEnd: () => console.log(state.hasPendingTap()) }
   *   },
   * })
   * ```
   */
  getExtension: <
    K extends keyof DependencyExtensions<Requires[number] | Optional[number]>,
  >(
    name: K,
  ) =>
    | DependencyExtensions<Requires[number] | Optional[number]>[K]
    | (K extends keyof DependencyExtensions<Requires[number]>
        ? never
        : undefined)
  /**
   * Observe a direct dependency. An absent optional provider returns an inert unsubscribe function.
   * @param name - Event owned by a direct dependency.
   * @param listener - Synchronous handler registered during setup.
   * @returns Idempotent unsubscribe function. Disposal also unsubscribes.
   * @example
   * ```typescript
   * import { definePlugin } from 'one-touch/plugin'
   * const watcher = definePlugin({ name: 'watcher', events: [], requires: ['tap'],
   *   setup({ subscribe }) {
   *     subscribe('tap', frame => console.log(frame.center))
   *     return {}
   *   },
   * })
   * ```
   */
  subscribe: <K extends DependencyEvent<Requires[number] | Optional[number]>>(
    name: K,
    listener: (
      payload: DependencyPayload<
        Requires[number] | Optional[number],
        NoInfer<K>,
        TRaw
      >,
    ) => void,
  ) => () => void
  /**
   * Resolved settings for this installation.
   */
  readonly options: Options
  /**
   * Register a repeatable session cleanup during setup, in registration order.
   * @param run - Clear session state after the returned reset hook.
   * @example
   * ```typescript
   * import { definePlugin } from 'one-touch/plugin'
   * const counter = definePlugin({ name: 'counter', events: [], setup({ onReset }) {
   *   let count = 0
   *   onReset(() => { count = 0 })
   *   return { onFrame() { count++ } }
   * } })
   * ```
   */
  onReset: (run: () => void) => void
  /**
   * Register cleanup during setup, including rollback when setup throws.
   * @param run - Release resources once after destroy, in reverse registration order.
   * @example
   * ```typescript
   * import { definePlugin } from 'one-touch/plugin'
   * const observer = definePlugin({ name: 'observer', events: [], setup({ onDispose }) {
   *   const controller = new AbortController()
   *   onDispose(() => controller.abort())
   *   return { onFrame() {} }
   * } })
   * ```
   */
  onDispose: (run: () => void) => void
  /**
   * Check whether a subscriber or competition needs this event.
   * @param name - Event declared by this plugin.
   * @returns Whether a subscriber or composition rule needs the event.
   * @example
   * ```typescript
   * import { definePlugin } from 'one-touch/plugin'
   * const observer = definePlugin({
   *   name: 'observer', events: ['tap'],
   *   setup: ctx => ({
   *     onFrame(frame) {
   *       if (ctx.isEventNeeded('tap')) console.log(frame.center)
   *     },
   *   }),
   * })
   * ```
   */
  isEventNeeded: (name: Event) => boolean
  /**
   * Dispatch one declared event synchronously.
   * @param name - Event declared by this plugin.
   * @param payload - Data matching the local declaration or GestureEventMap.
   * @example
   * ```typescript
   * import { definePlugin } from 'one-touch/plugin'
   * const press = definePlugin({
   *   name: 'press', events: ['tap'],
   *   setup: ctx => ({
   *     onFrame(frame) {
   *       if (frame.isFirst) ctx.emit('tap', frame)
   *     },
   *   }),
   * })
   * ```
   */
  emit: <K extends Event>(
    name: K,
    payload: Events[NoInfer<K> & keyof Events],
  ) => void
  /**
   * Trace a scalar during input or scheduled dispatch without emitting an event.
   * @param label - Measurement name within this plugin.
   * @param value - Diagnostic value. Numeric measurements must be finite.
   * @example
   * ```typescript
   * import { definePlugin } from 'one-touch/plugin'
   * const position = definePlugin({
   *   name: 'position', events: [],
   *   setup: ({ debug }) => ({ onMove: frame => debug('x', frame.center.x) }),
   * })
   * ```
   */
  debug: (label: string, value: PluginDebugValue) => void
  /**
   * Withdraw before activation for this session. Pass a diagnostic reason for the trace. Outside competition this only reports a failure.
   * @param reason - Diagnostic recorded in the failure trace. Defaults to "Recognizer declined".
   * @example
   * ```typescript
   * import { definePlugin } from 'one-touch/plugin'
   * const edge = definePlugin({ name: 'edge', events: ['swipe'],
   *   setup: ({ fail }) => ({ onFrame(frame) { if (frame.isFirst && frame.center.x > 24) fail() } }),
   * })
   * ```
   */
  fail: (reason?: string) => void
  /**
   * Schedule a task in milliseconds and return an idempotent cancellation function.
   * @param delayMs - Delay from the current dispatch in milliseconds.
   * @param run - Callback to invoke if the task remains active.
   * @returns A function that cancels the task.
   * @example
   * ```typescript
   * import { definePlugin } from 'one-touch/plugin'
   * const reminder = definePlugin({
   *   name: 'reminder', events: [],
   *   setup: ctx => ({
   *     onFrame(frame) {
   *       if (frame.isFirst) ctx.schedule(100, () => console.log('100 ms elapsed'))
   *     },
   *   }),
   * })
   * ```
   */
  schedule: (delayMs: number, run: () => void) => () => void
  /**
   * Share a value by initializer identity within one manager.
   * @param initialize - Stable factory shared by cooperating plugins.
   * @returns The cached value, created on first use.
   * @example
   * ```typescript
   * import { definePlugin } from 'one-touch/plugin'
   * const createCounter = () => ({ frames: 0 })
   * const counter = definePlugin({
   *   name: 'counter', events: [],
   *   setup(ctx) {
   *     const state = ctx.getShared(createCounter)
   *     return { onFrame() { state.frames++ } }
   *   },
   * })
   * ```
   */
  getShared: <TValue>(initialize: () => TValue) => TValue
}

/**
 * Per-manager state returned by setup.
 */
export interface PluginHooks<TRaw> {
  /**
   * Native actions reserved by this installation before the first contact.
   * Omitted actions remain available unless another recognizer reserves them.
   */
  readonly blockNative?: {
    /**
     * Reserve horizontal movement.
     */
    readonly panX?: boolean
    /**
     * Reserve vertical movement.
     */
    readonly panY?: boolean
    /**
     * Reserve two-finger zoom.
     */
    readonly pinchZoom?: boolean
    /**
     * Reserve double taps while allowing continuous zoom.
     */
    readonly doubleTapZoom?: boolean
  }
  /**
   * Process every accepted frame after its phase hook, including contact changes.
   * @param frame - Normalized input in the manager’s coordinate system.
   * @example
   * ```typescript
   * import type { PluginHooks } from 'one-touch/plugin'
   * import { createSession } from 'one-touch/core'
   * const hooks: PluginHooks<unknown> = { onFrame: frame => console.log(frame.center) }
   * const session = createSession({ onInput: frame => hooks.onFrame?.(frame) })
   * ```
   */
  onFrame?: (frame: GestureFrame<TRaw>) => void
  /**
   * Handle the first frame of a session.
   * @param frame - Normalized session input.
   * @example
   * ```typescript
   * import { definePlugin } from 'one-touch/plugin'
   * const observer = definePlugin({ name: 'observer', events: [],
   *   setup: () => ({ onStart: frame => console.log(frame.center) }),
   * })
   * ```
   */
  onStart?: (frame: GestureFrame<TRaw>) => void
  /**
   * Handle each movement.
   * @param frame - Normalized session input.
   * @example
   * ```typescript
   * import { definePlugin } from 'one-touch/plugin'
   * const observer = definePlugin({ name: 'observer', events: [],
   *   setup: () => ({ onMove: frame => console.log(frame.center) }),
   * })
   * ```
   */
  onMove?: (frame: GestureFrame<TRaw>) => void
  /**
   * Handle the final normal release.
   * @param frame - Normalized session input.
   * @example
   * ```typescript
   * import { definePlugin } from 'one-touch/plugin'
   * const observer = definePlugin({ name: 'observer', events: [],
   *   setup: () => ({ onEnd: frame => console.log(frame.center) }),
   * })
   * ```
   */
  onEnd?: (frame: GestureFrame<TRaw>) => void
  /**
   * Handle terminal cancellation before session reset. Partial cancellations reach onFrame.
   * @param frame - Normalized session input.
   * @example
   * ```typescript
   * import { definePlugin } from 'one-touch/plugin'
   * const observer = definePlugin({ name: 'observer', events: [],
   *   setup: () => ({ onCancel: frame => console.log(frame.center) }),
   * })
   * ```
   */
  onCancel?: (frame: GestureFrame<TRaw>) => void
  /**
   * Keep matching history when a competition ends on a silent normal release.
   * A losing round cancels its own tasks. A previous winner can still confirm
   * its pending result until the manager is cancelled, reset or destroyed.
   * @default false
   */
  readonly shouldPreserveOnRelease?: boolean
  /**
   * Clear session state while retaining subscriptions.
   * @example
   * ```typescript
   * import type { PluginHooks } from 'one-touch/plugin'
   * let frames = 0
   * const hooks: PluginHooks<unknown> = {
   *   onFrame() { frames++ },
   *   reset() { frames = 0 },
   * }
   * hooks.reset?.() // Clear the counter for the next session.
   * ```
   */
  reset?(): void
  /**
   * Release all resources even when reset has never run.
   * @example
   * ```typescript
   * import type { PluginHooks } from 'one-touch/plugin'
   * const timer = setInterval(() => console.log('active'), 1000)
   * const hooks: PluginHooks<unknown> = {
   *   onFrame() {},
   *   destroy() { clearInterval(timer) },
   * }
   * hooks.destroy?.() // Stop the timer.
   * ```
   */
  destroy?(): void
}

/**
 * Reusable definition with fresh state for each installation.
 */
export interface GesturePlugin<
  Name extends string,
  Event extends string,
  Defaults extends PluginDefaults<Name> | undefined = undefined,
  Resolved = MergedOptions<Name, Defaults>,
  Hooks = unknown,
  Requires extends readonly PluginDependency[] = readonly [],
  Optional extends readonly PluginDependency[] = readonly [],
> extends PluginDefinition<
  Name,
  Event,
  Defaults,
  Resolved,
  PluginOptions<Name, Defaults>,
  GestureEventMap,
  Hooks,
  Requires,
  Optional
> {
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
  Event extends string,
  Defaults extends PluginDefaults<Name> | undefined = undefined,
  Resolved = MergedOptions<Name, Defaults>,
  Options = PluginOptions<Name, Defaults>,
  Events = GestureEventMap,
  Hooks = unknown,
  Requires extends readonly PluginDependency[] = readonly [],
  Optional extends readonly PluginDependency[] = readonly [],
> {
  /**
   * Unique registration and extension key.
   */
  readonly name: Name
  /**
   * Direct dependencies in the same manager, installed before this plugin.
   */
  readonly requires?: Requires
  /**
   * Providers that may be absent but must precede this plugin when installed.
   */
  readonly optional?: Optional
  /**
   * Complete set of events this plugin may emit.
   */
  readonly events: readonly Event[]
  /**
   * Initial enabled state or a predicate evaluated once per session before apply.
   * @default true
   */
  readonly enabled?:
    | boolean
    | ((frame: GestureFrame, options: Resolved) => boolean)
  /**
   * Select sessions by their first frame and resolved installation settings.
   * @param frame - First normalized input.
   * @param options - Same settings as context.options.
   * @returns Whether this installation receives the session.
   * @example
   * ```typescript
   * import { definePlugin } from 'one-touch/plugin'
   * const edge = definePlugin({ name: 'edge', events: [],
   *   apply: frame => frame.center.x <= 24,
   *   setup: () => ({ onMove: console.log }),
   * })
   * ```
   */
  readonly apply?: (frame: GestureFrame, options: Resolved) => boolean
  /**
   * Optional factory configuration.
   */
  readonly options?: Options
  /**
   * Shallow base settings applied before factory and manager fields.
   */
  readonly defaults?: Defaults
  /**
   * Merge a settings layer without mutating inputs. Return the current object
   * for equivalent fields so pending recognitions survive identical patches.
   * @param current - Effective settings or previously supplied overrides.
   * @param patch - Fields from the next layer.
   * @returns Combined settings without adding unspecified defaults.
   */
  readonly mergeOptions?: (current: Options, patch: Options) => Options
  /**
   * Descriptive information retained on the registration.
   */
  readonly meta?: PluginMeta
  /**
   * Validate or normalize settings once before each setup.
   * @param options - Effective settings for this installation.
   * @returns The value exposed as context.options.
   * @example
   * ```typescript
   * import { definePlugin } from 'one-touch/plugin'
   * const drag = definePlugin({
   *   name: 'pan', events: [], defaults: { threshold: 8 },
   *   resolveOptions: ({ threshold }) => {
   *     const horizontal = typeof threshold === 'number' ? threshold : threshold[0]
   *     return Math.max(0, horizontal)
   *   },
   *   setup: ({ options }) => ({ onFrame() { console.log(options) } }),
   * })
   * ```
   */
  readonly resolveOptions?: (
    options: MergedOptions<Name, Defaults, Options>,
  ) => Resolved
  /**
   * Initialize hooks and any declared instance extension.
   * @param context - Manager services scoped to this registration.
   * @returns Fresh lifecycle hooks and any extension declared for this plugin.
   * @example
   * ```typescript
   * import { definePlugin } from 'one-touch/plugin'
   * import { createManager } from 'one-touch/manager'
   * const observer = definePlugin({
   *   name: 'observer', events: [],
   *   setup() {
   *     console.log('installed')
   *     return { onFrame: console.log }
   *   },
   * })
   * const manager = createManager({ plugins: [observer] }) // logs 'installed'
   * manager.destroy()
   * ```
   */
  setup: (
    context: PluginContext<
      Name,
      Event,
      unknown,
      Resolved,
      Events,
      Requires,
      Optional
    >,
  ) => PluginHooks<unknown>
    & Hooks
    & (Name extends keyof GestureExtensionMap
      ? { extension: GestureExtensionMap[Name] }
      : unknown)
}
