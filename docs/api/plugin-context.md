---
outline: 2
pageClass: api-detail
---

# Lifecycle & callbacks {#overview}

## PluginContext {#plugin-context}

Instance services scoped to the declaring plugin.

- **Import** `one-touch/plugin`, `@one-touch/plugin`

- **Type**

  ```ts
  interface PluginContext<
    Name extends string,
    Event extends string,
    TRaw,
    Options = PluginOptions<Name> | undefined,
    Events = GestureEventMap<TRaw>,
    Requires extends readonly PluginDependency[] = readonly [],
    Optional extends readonly PluginDependency[] = readonly [],
  > {
    getExtension: <
      K extends keyof DependencyExtensions<Requires[number] | Optional[number]>,
    >(
      name: K,
    ) =>
      | DependencyExtensions<Requires[number] | Optional[number]>[K]
      | (K extends keyof DependencyExtensions<Requires[number]>
          ? never
          : undefined)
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
    readonly options: Options
    onReset: (run: () => void) => void
    onDispose: (run: () => void) => void
    isEventNeeded: (name: Event) => boolean
    emit: <K extends Event>(
      name: K,
      payload: Events[NoInfer<K> & keyof Events],
    ) => void
    debug: (label: string, value: PluginDebugValue) => void
    fail: (reason?: string) => void
    schedule: (delayMs: number, run: () => void) => () => void
    getShared: <TValue>(initialize: () => TValue) => TValue
  }
  ```

- **Members**

  - `getExtension` Read a capability from an earlier registration in this manager.
  - `subscribe` Observe a direct dependency. An absent optional provider returns an inert unsubscribe function.
  - `options` Resolved settings for this installation.
  - `onReset` Register a repeatable session cleanup during setup, in registration order.
  - `onDispose` Register cleanup during setup, including rollback when setup throws.
  - `isEventNeeded` Check whether a subscriber or competition needs this event.
  - `emit` Dispatch one declared event synchronously.
  - `debug` Trace a scalar during input or scheduled dispatch without emitting an event.
  - `fail` Withdraw before activation for this session. Pass a diagnostic reason for the trace. Outside competition this only reports a failure.
  - `schedule` Schedule a task in milliseconds and return an idempotent cancellation function.
  - `getShared` Share a value by initializer identity within one manager.

- **Example**

  ```ts
  import type { PluginContext } from 'one-touch/plugin'

  type Schedule = PluginContext<'tap', 'tap', unknown>['schedule']
  ```

- **See also**

  [GestureEventMap](./plugin-registry.md#gesture-event-map) · [PluginDependency](./plugin.md#plugin-dependency) · [PluginDebugValue](./plugin-context.md#plugin-debug-value) · [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/plugin.ts)

## PluginHooks {#plugin-hooks}

Per-manager state returned by setup.

- **Import** `one-touch/plugin`, `@one-touch/plugin`

- **Type**

  ```ts
  interface PluginHooks<TRaw> {
    readonly blockNative?: {
      readonly panX?: boolean
      readonly panY?: boolean
      readonly pinchZoom?: boolean
      readonly doubleTapZoom?: boolean
    }
    onFrame?: (frame: GestureFrame<TRaw>) => void
    onStart?: (frame: GestureFrame<TRaw>) => void
    onMove?: (frame: GestureFrame<TRaw>) => void
    onEnd?: (frame: GestureFrame<TRaw>) => void
    onCancel?: (frame: GestureFrame<TRaw>) => void
    readonly shouldPreserveOnRelease?: boolean
    reset?(): void
    destroy?(): void
  }
  ```

- **Members**

  - `blockNative` Reserve horizontal scrolling, vertical scrolling, pinch zoom or double-tap zoom. Return `blockNative` from `setup` to reserve native actions for a plugin. For example, `blockNative: { panX: true }` reserves horizontal movement. Derive the flags from resolved options. Omitted flags add no restrictions.
  - `onFrame` Process every accepted frame after its phase hook, including contact changes.
  - `onStart` Handle the first frame of a session.
  - `onMove` Handle each movement.
  - `onEnd` Handle the final normal release.
  - `onCancel` runs only when the entire session is cancelled. Observe partial cancellations in `onFrame`.
  - `shouldPreserveOnRelease` Keep matching history after a silent release. A losing round cancels its own tasks. A previous winner can still confirm its pending result.
  - `reset` Clear session state while retaining subscriptions.
  - `destroy` Release all resources even when reset has never run.

- **Example**

  ```ts
  import type { PluginHooks } from 'one-touch/plugin'

  const hooks: PluginHooks<unknown> = {
    onFrame: frame => console.log(frame.center),
  }
  ```

- **See also**

  [GestureFrame](./core.md#gesture-frame) · [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/plugin.ts)

## PluginDebugValue {#plugin-debug-value}

A diagnostic value that cannot retain a frame, native event or plugin instance.

- **Import** `one-touch/plugin`, `@one-touch/plugin`

- **Type**

  ```ts
  type PluginDebugValue = string | number | boolean | null
  ```

- **Example**

  ```ts
  import type { PluginDebugValue } from 'one-touch/plugin'

  const velocity: PluginDebugValue = 0.5
  ```

- **See also**

  [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/plugin.ts)

## CallbackName {#callback-name}

Callback option corresponding to a plugin event key.

- **Import** `@one-touch/plugin`

- **Type**

  ```ts
  type CallbackName<K extends string> =
    `${typeof CALLBACK_PREFIX}${Capitalize<K>}`
  ```

- **Example**

  ```ts
  import type { CallbackName } from '@one-touch/plugin'

  const callback: CallbackName<'tap'> = 'onTap'
  ```

- **See also**

  [CALLBACK_PREFIX](./plugin-context.md#callback-prefix) · [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/callbacks.ts)

## GestureCallbacks {#gesture-callbacks}

Derive the callback spelling used by createGesture.

- **Import** `@one-touch/plugin`

- **Type**

  ```ts
  type GestureCallbacks<Events> = {
    [K in keyof Events & string as CallbackName<K>]?: (event: Events[K]) => void
  }
  ```

- **Example**

  ```ts
  import type { GestureCallbacks } from '@one-touch/plugin'

  const handlers: GestureCallbacks<{ step: number }> = {
    onStep: value => console.log(value),
  }
  ```

- **See also**

  [CallbackName](./plugin-context.md#callback-name) · [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/callbacks.ts)

## CALLBACK_PREFIX {#callback-prefix}

Prefix for callback options generated from plugin event names.

- **Import** `@one-touch/plugin`

- **Type**

  ```ts
  const CALLBACK_PREFIX = 'on'
  ```

- **Example**

  ```ts
  import { CALLBACK_PREFIX } from '@one-touch/plugin'

  console.log(CALLBACK_PREFIX + 'Tap')
  ```

- **See also**

  [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/constants.ts)
