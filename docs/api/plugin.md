---
outline: 2
pageClass: api-detail
---

# Plugin definitions {#overview}

## definePlugin() {#define-plugin}

Declare a plugin with a local event dictionary or an array of registered event names.

- **Import** `one-touch/plugin`, `@one-touch/plugin`

- **Type**

  ```ts
  function definePlugin<
    const Name extends string,
    Events extends Record<string, unknown>,
    Defaults extends PluginDefaults<Name> | undefined = undefined,
    Factory = never,
    Resolved = MergedOptions<
      Name,
      Defaults,
      PluginOptions<Name, Defaults, Factory>
    >,
    Hooks = unknown,
    const Requires extends readonly PluginDependency[] = readonly [],
    const Optional extends readonly PluginDependency[] = readonly [],
  >(
    definition: Omit<
      PluginDefinition<
        Name,
        keyof Events & string,
        Defaults,
        Resolved,
        PluginOptions<Name, Defaults, Factory>,
        Events,
        Hooks,
        Requires,
        Optional
      >,
      'events' | 'options'
    > & {
      events: {
        [K in keyof Events]: K extends OwnedEvent<Name>
          ? ReturnType<typeof event<Events[K]>>
          : never
      }
      options?: Name extends keyof GestureOptionsMap
        ? GestureOptionsMap[Name]
        : Factory & (Defaults extends object ? Partial<Defaults> : unknown)
    },
  ): PluginDefinition<
    Name,
    keyof Events & string,
    Defaults,
    Resolved,
    PluginOptions<Name, Defaults, Factory>,
    Events,
    Extension<Hooks>,
    Requires,
    Optional
  > & {
    readonly protocol: typeof PLUGIN_PROTOCOL
    readonly eventTypes?: Events
  }
  function definePlugin<
    const Name extends string,
    const E extends EventName & OwnedEvent<Name>,
    Defaults extends PluginDefaults<Name> | undefined = undefined,
    Resolved = MergedOptions<Name, Defaults>,
    Hooks = unknown,
    const Requires extends readonly PluginDependency[] = readonly [],
    const Optional extends readonly PluginDependency[] = readonly [],
  >(
    definition: PluginDefinition<
      Name,
      E,
      Defaults,
      Resolved,
      PluginOptions<Name, Defaults>,
      GestureEventMap,
      Hooks,
      Requires,
      Optional
    >,
  ): GesturePlugin<
    Name,
    E,
    Defaults,
    Resolved,
    Extension<Hooks>,
    Requires,
    Optional
  >
  ```

- **Parameters**

  - `definition` — Event declarations and per-manager setup. A dictionary infers local payloads from `event<T>()`. An array uses names from `GestureEventMap`. Pass `events: []` for an observer.

- **Returns**

  A registration with the protocol's ordered event name array.

- **Example**

  ```ts
  import { definePlugin, event } from 'one-touch/plugin'
  const steps = definePlugin({
    name: 'steps',
    events: { step: event<number>() },
    setup: ({ emit }) => ({ onStart: frame => emit('step', frame.center.x) }),
  })
  ```

- **See also**

  [PluginDependency](./plugin.md#plugin-dependency) · [PluginDefinition](./plugin.md#plugin-definition) · [GestureOptionsMap](./plugin-registry.md#gesture-options-map) · [PLUGIN_PROTOCOL](./plugin.md#plugin-protocol) · [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/core.ts)

## event() {#event}

Declare a local payload without constructing a sample event.

- **Import** `one-touch/plugin`, `@one-touch/plugin`

- **Type**

  ```ts
  function event<Payload>(): (payload: Payload) => Payload
  ```

- **Returns**

  A type marker discarded when the event names are collected.

- **Example**

  ```ts
  import { event } from 'one-touch/plugin'
  const events = { step: event<{ distance: number }>() }
  ```

- **See also**

  [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/core.ts)

## PLUGIN_PROTOCOL {#plugin-protocol}

Runtime contract shared by plugin definitions and managers.

- **Import** `one-touch/plugin`, `@one-touch/plugin`

- **Type**

  ```ts
  const PLUGIN_PROTOCOL: 1
  ```

- **Example**

  ```ts
  import { PLUGIN_PROTOCOL } from 'one-touch/plugin'

  console.log(PLUGIN_PROTOCOL)
  ```

- **See also**

  [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/constants.ts)

## GesturePlugin {#gesture-plugin}

Reusable definition with fresh state for each installation.

- **Import** `one-touch/plugin`, `@one-touch/plugin`

- **Type**

  ```ts
  interface GesturePlugin<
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
    readonly protocol: typeof PLUGIN_PROTOCOL
  }
  ```

- **Members**

  - `protocol` Required manager protocol.

- **Example**

  ```ts
  import type { GesturePlugin } from 'one-touch/plugin'

  type TapProtocol = GesturePlugin<'tap', 'tap'>['protocol']
  ```

- **See also**

  [PluginDependency](./plugin.md#plugin-dependency) · [PluginDefinition](./plugin.md#plugin-definition) · [GestureEventMap](./plugin-registry.md#gesture-event-map) · [PLUGIN_PROTOCOL](./plugin.md#plugin-protocol) · [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/plugin.ts)

## PluginDefinition {#plugin-definition}

Definition checked before the helper attaches the protocol.

- **Import** `one-touch/plugin`, `@one-touch/plugin`

- **Type**

  ```ts
  interface PluginDefinition<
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
    readonly name: Name
    readonly requires?: Requires
    readonly optional?: Optional
    readonly events: readonly Event[]
    readonly enabled?:
      | boolean
      | ((frame: GestureFrame, options: Resolved) => boolean)
    readonly apply?: (frame: GestureFrame, options: Resolved) => boolean
    readonly options?: Options
    readonly defaults?: Defaults
    readonly mergeOptions?: (current: Options, patch: Options) => Options
    readonly meta?: PluginMeta
    readonly resolveOptions?: (
      options: MergedOptions<Name, Defaults, Options>,
    ) => Resolved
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
        ? {
            extension: GestureExtensionMap[Name]
          }
        : unknown)
  }
  ```

- **Members**

  - `name` Unique registration and extension key.
  - `requires` Direct dependencies in the same manager, installed before this plugin.
  - `optional` Providers that may be absent but must precede this plugin when installed.
  - `events` Complete set of events this plugin may emit.
  - `enabled` Initial enabled state or a predicate evaluated once per session before apply.
  - `apply` Select sessions by their first frame and resolved installation settings.
  - `options` Optional factory configuration.
  - `defaults` Shallow base settings applied before factory and manager fields.
  - `meta` Descriptive information retained on the registration.
  - `mergeOptions` Combine settings without mutating inputs. Return the original object for an equivalent patch to preserve pending work.
  - `resolveOptions` Validate or normalize settings once before each setup.
  - `setup` Initialize hooks and any declared instance extension.

- **Example**

  ```ts
  import type { PluginDefinition } from 'one-touch/plugin'

  type Setup = PluginDefinition<'tap', 'tap'>['setup']
  ```

- **See also**

  [GestureEventMap](./plugin-registry.md#gesture-event-map) · [PluginDependency](./plugin.md#plugin-dependency) · [GestureFrame](./core.md#gesture-frame) · [PluginMeta](./plugin.md#plugin-meta) · [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/plugin.ts)

## PluginMeta {#plugin-meta}

Descriptive information for documentation and diagnostics.

- **Import** `one-touch/plugin`, `@one-touch/plugin`

- **Type**

  ```ts
  interface PluginMeta {
    readonly description?: string
    readonly version?: string
    readonly tags?: readonly string[]
  }
  ```

- **Members**

  - `description` Purpose of the registration.
  - `version` Plugin release version, independent of the manager protocol.
  - `tags` Categories for grouping related plugins.

- **Example**

  ```ts
  import type { PluginMeta } from 'one-touch/plugin'

  const meta: PluginMeta = { tags: ['press'] }
  ```

- **See also**

  [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/plugin.ts)

## PluginDependency {#plugin-dependency}

Reference a registration for local inference or a name for registry-based plugins.

- **Import** `one-touch/plugin`, `@one-touch/plugin`

- **Type**

  ```ts
  type PluginDependency =
    | string
    | {
        readonly name: string
        readonly events: readonly string[]
        setup: (context: never) => unknown
      }
  ```

- **Example**

  ```ts
  import type { PluginDependency } from 'one-touch/plugin'

  const required: PluginDependency = 'tap'
  ```

- **See also**

  [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/plugin.ts)
