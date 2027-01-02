---
outline: 2
pageClass: api-detail
---

# React {#overview}

## usePluginGesture() {#use-plugin-gesture}

Install only the given recognizers for this component.

- **Import** `one-touch/react`, `@one-touch/react`

- **Type**

  ```ts
  function usePluginGesture<
    const TPlugins extends readonly PluginRegistration[],
    TRaw = unknown,
  >(
    options: PluginGestureOptions<TPlugins, TRaw>,
  ): GestureBinding<TRaw, TPlugins, false>
  ```

- **Parameters**

  - `options` — Stable plugins and their settings and callbacks.

- **Returns**

  Component handlers, session controls and browser ref.

- **Example**

  ```ts
  import { usePluginGesture } from 'one-touch/react'
  import { createTap } from 'one-touch/recognizers'
  const plugins = [createTap()] as const
  function useTap() {
    return usePluginGesture({
      plugins,
      onTap: event => console.log(event.center),
    })
  }
  ```

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [PluginGestureOptions](./bindings.md#plugin-gesture-options) · [Package guide](../packages/react.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/react/src/controller.ts)

## useGesture() {#use-gesture}

Own one gesture session for the lifetime of a React component.

- **Import** `one-touch/react`, `@one-touch/react`

- **Type**

  ```ts
  function useGesture<
    TRaw = unknown,
    const TPlugins extends readonly PluginRegistration[] = readonly [],
    const TOnly extends NonNullable<UseGestureOptions['only']> = NonNullable<
      UseGestureOptions['only']
    >,
  >(
    options: UseGestureOptions<TRaw, TPlugins, TOnly>,
  ): GestureBinding<TRaw, TPlugins, true, TOnly>
  function useGesture<TRaw = unknown>(): GestureBinding<TRaw>
  ```

- **Parameters**

  - `options` — Thresholds, callbacks, plugins and optional touch-action.

- **Returns**

  A browser ref, component handlers and session controls.

  Select built-ins with `only: ['pan', 'tap']`. Omit `only` for all nine or pass `[]` for just the appended plugins. Select `tap` for single and double taps. Array order does not change dispatch order. An equivalent set of names preserves active contacts and timers. Adding or removing a name rebuilds the manager. Use an inline array or `as const` for precise event and option types.

- **Example**

  ```ts
  import { useGesture } from 'one-touch/react'
  function useDrag() {
    return useGesture({ onPan: event => console.log(event.movement) })
  }
  ```

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [UseGestureOptions](./bindings.md#use-gesture-options) · [Package guide](../packages/react.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/react/src/core.ts)
