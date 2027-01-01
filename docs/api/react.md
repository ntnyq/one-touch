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
  >(options: UseGestureOptions<TRaw, TPlugins>): GestureBinding<TRaw, TPlugins>
  function useGesture<TRaw = unknown>(): GestureBinding<TRaw>
  ```

- **Parameters**

  - `options` — Thresholds, callbacks, plugins and optional touch-action.

- **Returns**

  A browser ref, component handlers and session controls.

- **Example**

  ```ts
  import { useGesture } from 'one-touch/react'
  function useDrag() {
    return useGesture({ onPan: event => console.log(event.movement) })
  }
  ```

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [UseGestureOptions](./bindings.md#use-gesture-options) · [Package guide](../packages/react.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/react/src/core.ts)
