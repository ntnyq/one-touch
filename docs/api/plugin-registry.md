---
outline: 2
pageClass: api-detail
---

# Type registries {#overview}

## EventName {#event-name}

Public event names known to the current compilation.

- **Import** `one-touch/plugin`, `@one-touch/plugin`

- **Type**

  ```ts
  type EventName = Extract<keyof GestureEventMap, string>
  ```

- **Example**

  ```ts
  import type { EventName } from 'one-touch/plugin'

  const event: EventName = 'tap'
  ```

- **See also**

  [GestureEventMap](./plugin-registry.md#gesture-event-map) · [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/plugin.ts)

## GestureEventMap {#gesture-event-map}

Augment this registry with payloads indexed by public event name.

- **Import** `one-touch/plugin`, `@one-touch/plugin`

- **Type**

  ```ts
  interface GestureEventMap<TRaw = unknown> extends BuiltinEvents<TRaw> {}
  ```

- **Example**

  ```ts
  import type { GestureEventMap } from 'one-touch/plugin'

  type TapPayload = GestureEventMap['tap']
  ```

- **See also**

  [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/plugin.ts)

## GestureExtensionMap {#gesture-extension-map}

Augment with instance capabilities indexed by plugin name.

- **Import** `one-touch/plugin`, `@one-touch/plugin`

- **Type**

  ```ts
  interface GestureExtensionMap {}
  ```

- **Example**

  ```ts
  import type { GestureExtensionMap } from 'one-touch/plugin'

  type InstalledExtensions = keyof GestureExtensionMap
  ```

- **See also**

  [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/plugin.ts)

## GestureOptionsMap {#gesture-options-map}

Augment with configuration types indexed by plugin name.

- **Import** `one-touch/plugin`, `@one-touch/plugin`

- **Type**

  ```ts
  interface GestureOptionsMap
    extends Omit<BuiltinOptions, 'doubleTap'>, AdvancedOptions {
    tap: BuiltinOptions['tap'] & Partial<Pick<BuiltinOptions, 'doubleTap'>>
  }
  ```

- **Example**

  ```ts
  import type { GestureOptionsMap } from 'one-touch/plugin'

  type SwipeOptions = GestureOptionsMap['swipe']
  ```

- **See also**

  [BuiltinOptions](./plugin-options.md#builtin-options) · [AdvancedOptions](./plugin-options.md#advanced-options) · [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/plugin.ts)

## GesturePluginMap {#gesture-plugin-map}

Optionally restrict a plugin name to a union of owned event names.

- **Import** `one-touch/plugin`, `@one-touch/plugin`

- **Type**

  ```ts
  interface GesturePluginMap {}
  ```

- **Example**

  ```ts
  import type { GesturePluginMap } from 'one-touch/plugin'

  type RegisteredPlugins = keyof GesturePluginMap
  ```

- **See also**

  [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/plugin.ts)
