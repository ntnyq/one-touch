---
outline: 2
pageClass: api-detail
---

# Solid {#overview}

## createGesture() {#create-gesture}

Bind the preset and optional plugins to a Solid owner.

- **Import** `one-touch/solid`, `@one-touch/solid`

- **Type**

  ```ts
  function createGesture<
    TRaw = unknown,
    const TPlugins extends readonly PluginRegistration[] = readonly [],
    const TOnly extends NonNullable<UseGestureOptions['only']> = NonNullable<
      UseGestureOptions['only']
    >,
  >(
    options?:
      | UseGestureOptions<TRaw, TPlugins, TOnly>
      | (() => UseGestureOptions<TRaw, TPlugins, TOnly>),
  ): GestureBinding<TRaw, TPlugins, true, TOnly>
  ```

- **Parameters**

  - `options` — Current recognizer settings and callbacks or a reactive accessor.

- **Returns**

  Stable controls and a JSX ref.

  Select built-ins with `only: ['pan', 'tap']`. Omit `only` for all nine or pass `[]` for just the appended plugins. Select `tap` for single and double taps. Array order does not change dispatch order. An equivalent set of names preserves active contacts and timers. Adding or removing a name rebuilds the manager. Use an inline array or `as const` for precise event and option types.

- **Example**

  ```ts
  import { createGesture } from 'one-touch/solid'
  const binding = createGesture({ onTap: console.log })
  ```

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [UseGestureOptions](./bindings.md#use-gesture-options) · [Package guide](../packages/solid.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/solid/src/core.ts)

## createPluginGesture() {#create-plugin-gesture}

Bind only the registered plugins to a Solid owner.

- **Import** `one-touch/solid`, `@one-touch/solid`

- **Type**

  ```ts
  function createPluginGesture<
    const TPlugins extends readonly PluginRegistration[],
    TRaw = unknown,
  >(
    options:
      | PluginGestureOptions<TPlugins, TRaw>
      | (() => PluginGestureOptions<TPlugins, TRaw>),
  ): GestureBinding<TRaw, TPlugins, false>
  ```

- **Parameters**

  - `options` — Current recognizer settings and callbacks or a reactive accessor.

- **Returns**

  Stable controls and a JSX ref.

- **Example**

  ```ts
  import { createTap } from 'one-touch/recognizers'
  import { createPluginGesture } from 'one-touch/solid'
  const binding = createPluginGesture({
    plugins: [createTap()],
    onTap: console.log,
  })
  ```

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [PluginGestureOptions](./bindings.md#plugin-gesture-options) · [Package guide](../packages/solid.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/solid/src/core.ts)
