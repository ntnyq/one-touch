---
outline: 2
pageClass: api-detail
---

# Gesture management {#overview}

## createManager() {#create-manager}

Create an isolated input session with a chosen set of recognizers and composition rules.

- **Import** `one-touch/manager`, `@one-touch/manager`

- **Type**

  ```ts
  function createManager<
    const TPlugins extends readonly PluginRegistration[],
    TRaw = unknown,
  >(config: ManagerOptions<TPlugins, TRaw>): GestureManager<TPlugins, TRaw>
  ```

- **Parameters**

  Provide plugins in processing order through `config.plugins`. Fixed tuples are checked for [event and callback name conflicts](./registrations.md#checked-plugins). Use `config.rules` to coordinate recognizers. Set `config.options` by plugin name, for example `options: { tap: { tolerance: 8 } }`.

  `pointerCancel` defaults to `'session'`. Set `pointerCancel: 'contact'` to retain previously tracked contacts still in `points` and absent from `changedPoints` on a `cancel` frame. A partial cancellation has `isLast: false`. Changes containing only unrelated IDs are ignored. The session ends when no contacts remain, when `changedPoints` is empty or when you call `cancel()`. Partial cancellation reaches plugin `onFrame` and manager `onInput`. Only terminal cancellation invokes the plugin’s `onCancel` hook and clears the session.

- **Returns**

  A `GestureManager`. TypeScript infers event names, callback payloads and methods on `extensions` from the plugin tuple.

- **Details**

  Call the function returned by `subscribe()` to unsubscribe. A `once()` listener removes itself on first delivery. Use `updateOptions()` to configure installed plugins. Destroy and recreate the manager to change the plugin list.

- **Example**

  ```ts
  import { createManager } from 'one-touch/manager'
  import { createTap } from 'one-touch/recognizers'

  const manager = createManager({
    plugins: [createTap()],
    options: { tap: { tolerance: 8 } },
  })
  const stop = manager.subscribe('tap', frame => console.log(frame.center))

  function dispose() {
    stop()
    manager.destroy()
  }
  ```

- **See also**

  [createTap()](./recognizers-press.md#create-tap) · [Composition](../guide/composition.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/core.ts)

## createNestedGesture() {#create-nested-gesture}

Route a single binding through ordered managers. A rejected move cancels the current owner and starts the next at the previous contact positions.

- **Import** `one-touch/manager`, `@one-touch/manager`

- **Type**

  ```ts
  function createNestedGesture<TRaw = unknown>(
    candidates: readonly Candidate<TRaw>[],
    options?: {
      native?: (frame: GestureFrame<TRaw>, delta: Point) => boolean
      reselectOnDirectionChange?: boolean
    },
  ): GestureInstance<TRaw>
  ```

- **Parameters**

  - `candidates` — Highest priority first, typically child before parent.
  - `options.native` — Return true to give the host control until release. Omit to keep routing among candidates.
  - `options.reselectOnDirectionChange` — Reconsider higher priorities on reversal or a dominant axis change. Defaults to false.

- **Returns**

  A bindable session. Destruction resets the supplied managers.

- **Example**

  ```ts
  import { createGesture } from 'one-touch'
  import { createNestedGesture } from 'one-touch/manager'
  const child = createGesture(),
    parent = createGesture()
  const session = createNestedGesture(
    [
      { gesture: child, accepts: (_, delta) => delta.x <= 0 },
      { gesture: parent },
    ],
    { native: (_, delta) => Math.abs(delta.y) > Math.abs(delta.x) },
  )
  session.destroy()
  ```

- **See also**

  [GestureFrame](./core.md#gesture-frame) · [Point](./math-geometry.md#point) · [Package guide](../packages/manager.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/nested.ts)

## createLogicalClock() {#create-logical-clock}

Create a zero-based scheduler for synchronous tests or paced playback.

- **Import** `@one-touch/manager`

- **Type**

  ```ts
  function createLogicalClock(): {
    clock: GestureClock
    advanceTo: (target?: number) => Generator<number, void, unknown>
    getPendingCount: () => number
    clear: () => void
  }
  ```

- **Returns**

  A manager clock, queue controls and an iterator yielding milliseconds to wait before each deadline. Exhaust it to reach the absolute target.

- **Example**

  ```ts
  import { createLogicalClock } from '@one-touch/manager'
  const timer = createLogicalClock()
  timer.clock.schedule(5, () => console.log(timer.clock.getTime()))
  Array.from(timer.advanceTo(10)) // logs 5
  ```

- **See also**

  [GestureClock](./manager.md#gesture-clock) · [Package guide](../packages/manager.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/clock.ts)

## GestureManager {#gesture-manager}

Core session with typed subscriptions and namespaced plugin capabilities.

- **Import** `one-touch/manager`, `@one-touch/manager`

- **Type**

  ```ts
  type GestureManager<
    TPlugins extends readonly PluginRegistration[],
    TRaw = unknown,
  > = Omit<GestureInstance<TRaw>, 'enable' | 'disable'> & {
    observeNativeBehavior(
      listener: (
        blocked: NonNullable<PluginHooks<TRaw>['blockNative']>,
      ) => void,
    ): () => void
    updateOptions: (patch: OptionPatch<TPlugins>) => void
    disable(name?: TPlugins[number]['name']): void
    enable(name?: TPlugins[number]['name']): void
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
          : ReturnType<P['setup']> extends {
                extension: unknown
              }
            ? P['name']
            : never
      ]: ReturnType<P['setup']>['extension']
    }
    once<K extends TPlugins[number]['events'][number]>(
      name: K,
      listener: (
        event: PluginEvents<TPlugins[number], TRaw>[NoInfer<K>],
      ) => void,
    ): () => void
    subscribe<K extends TPlugins[number]['events'][number]>(
      name: K,
      listener: (
        event: PluginEvents<TPlugins[number], TRaw>[NoInfer<K>],
      ) => void,
    ): () => void
  } & PluginInspection<TPlugins[number]>
  ```

- **Input controls**

  Call `disable()` to cancel the current session and clear pending tasks. While input is disabled, plugins cannot schedule tasks, even during `updateOptions()`. After `enable()`, input starts with a new press. Individually disabled plugins stay disabled. Pass a registered name to control one plugin.

- **Plugin inspection**

  Call `observeNativeBehavior(listener)` for an immediate snapshot of enabled plugins’ restrictions. Any `true` flag reserves that action. The manager recomputes after enablement changes, pause, resume and successful configuration replacements. Further notifications only fire when the restrictions change. Call the returned function to unsubscribe. Destruction clears observers. When pausing or replacing a configuration, committed changes still reach the remaining observers if cleanup fails. If cleanup and notification both throw, the caller receives the first error.

  Use `getPlugins()` to list registrations in dispatch order and `getDependencyGraph()` to inspect direct dependencies. Call `getPluginOptions(name)` for a snapshot of defaults, factory settings, manager overrides and resolved options.

  Check individual fields for `undefined` before use. Snapshots copy arrays and own enumerable data fields, preserving cycles. Functions, accessors, typed arrays and `DataView` appear as `undefined`. Plugins still receive the original values.

- **Example**

  ```ts
  import { createManager, type GestureManager } from 'one-touch/manager'
  import { createPan, createTap } from 'one-touch/recognizers'

  const plugins = [createPan(), createTap()] as const
  const manager: GestureManager<typeof plugins> = createManager({ plugins })
  manager.disable('pan')
  manager.disable()
  manager.enable() // Tap only
  manager.enable('pan')
  manager.destroy()
  ```

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [GestureExtensionMap](./plugin-registry.md#gesture-extension-map) · [PluginEvents](./registrations.md#plugin-events) · [Package guide](../packages/manager.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/types.ts)

## ManagerOptions {#manager-options}

Configure registered plugins alongside the session callbacks.

- **Import** `one-touch/manager`, `@one-touch/manager`

- **Type**

  ```ts
  type ManagerOptions<
    TPlugins extends readonly PluginRegistration[],
    TRaw,
  > = CoreGestureOptions<TRaw> & {
    clock?: GestureClock
    trace?: (entry: GestureTrace) => void
    lifecycleNow?: () => number
    plugins: CheckedPlugins<TPlugins>
    rules?: readonly CompositionRule<NoInfer<TPlugins[number]['name']>>[]
    options?: NoInfer<OptionPatch<TPlugins>>
  } & NoInfer<PluginCallbacks<TPlugins[number], TRaw>> & {
      [
        K in Exclude<
          EventName,
          NoInfer<TPlugins[number]['events'][number]>
        > as CallbackName<K>
      ]?: never
    }
  ```

- **Details**

  Event names in `plugins` must be unique. Generated callback keys must be distinct from `onInput` and other callback keys.

  For explicit registrations, pass overrides in `options[name]`. Keep `plugins`, `rules`, callbacks, clocks and tracing at the top level. Call `updateOptions({ pan: { threshold: 8 } })` with the settings map directly when `pan` is installed. Only own properties supply the settings map and its entries. Both initial settings and patches must be non-array objects. Unknown keys fail before setup or replacement. Use `options.tap.doubleTap` for the tap matching window. Call `updateOptions({ tap: { doubleTap: { distance: 16 } } })` to keep the current interval.

- **Lifecycle timing**

  Set both `trace` and `lifecycleNow` to measure plugin operations. Supply a monotonic millisecond source such as `() => performance.now()`. Gesture timers still use `clock`. See [createDebugger()](./debugging.md#create-debugger).

- **Example**

  ```ts
  import type { ManagerOptions } from 'one-touch/manager'

  const config: ManagerOptions<readonly [], unknown> = { plugins: [] }
  ```

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [CoreGestureOptions](./core.md#core-gesture-options) · [GestureClock](./manager.md#gesture-clock) · [GestureTrace](./manager.md#gesture-trace) · [Package guide](../packages/manager.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/types.ts)

## GestureClock {#gesture-clock}

Logical clock supplied by a replay driver.

- **Import** `one-touch/manager`, `@one-touch/manager`

- **Type**

  ```ts
  interface GestureClock {
    getTime: () => number
    schedule: (delayMs: number, run: () => void) => () => void
  }
  ```

- **Members**

  - `getTime` Current logical time in milliseconds.
  - `schedule` Defer a task until after dispatch and return an idempotent cancellation function.

- **Example**

  ```ts
  import type { GestureClock } from 'one-touch/manager'

  const now = (clock: GestureClock) => clock.getTime()
  ```

- **See also**

  [Package guide](../packages/manager.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/types.ts)

## GestureTrace {#gesture-trace}

Dispatch metadata in milliseconds, excluding native events and plugin payloads.

- **Import** `one-touch/manager`, `@one-touch/manager`

- **Type**

  ```ts
  type GestureTrace = {
    readonly timeStamp: number
  } & (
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
        readonly kind: typeof TRACE.debug
        readonly plugin: string
        readonly label: string
        readonly value: PluginDebugValue
      }
    | {
        readonly kind: typeof TRACE.lifecycle
        readonly plugin: string
        readonly phase:
          | 'setup'
          | 'onStart'
          | 'onMove'
          | 'onEnd'
          | 'onCancel'
          | 'onFrame'
          | 'subscription'
          | 'timer'
          | 'reset'
          | 'destroy'
        readonly outcome: 'success' | 'error'
        readonly durationMs: number
      }
    | {
        readonly kind: typeof TRACE.failure
        readonly plugin: string
        readonly reason: string
      }
    | {
        readonly kind: typeof TRACE.reset | typeof TRACE.destroy
      }
  )
  ```

- **Example**

  ```ts
  import type { GestureTrace } from 'one-touch/manager'

  const eventName = (t: GestureTrace) =>
    t.kind === 'event' ? t.event : undefined
  ```

- **See also**

  [TRACE](./manager.md#trace) · [InputType](./core.md#input-type-union) · [PluginDebugValue](./plugin-context.md#plugin-debug-value) · [Package guide](../packages/manager.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/types.ts)

## TRACE {#trace}

Diagnostic records emitted during dispatch and cleanup.

- **Import** `@one-touch/manager`

- **Type**

  ```ts
  const TRACE: {
    readonly input: 'input'
    readonly lifecycle: 'lifecycle'
    readonly event: 'event'
    readonly debug: 'debug'
    readonly failure: 'failure'
    readonly reset: 'reset'
    readonly destroy: 'destroy'
  }
  ```

- **Example**

  ```ts
  import { TRACE } from '@one-touch/manager'

  console.log(TRACE.event)
  ```

- **See also**

  [Package guide](../packages/manager.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/constants.ts)
