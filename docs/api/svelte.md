---
outline: 2
pageClass: api-detail
---

# Svelte {#overview}

## gesture() {#gesture}

Bind the preset and optional plugins to a Svelte element.

- **Import** `one-touch/svelte`, `@one-touch/svelte`

- **Type**

  ```ts
  function gesture<
    TRaw = unknown,
    const TPlugins extends readonly PluginRegistration[] = readonly [],
  >(
    node: GestureTarget,
    options?: UseGestureOptions<TRaw, TPlugins>,
  ): {
    gesture: GestureBinding<TRaw, TPlugins>['gesture']
    update(value?: UseGestureOptions<TRaw, TPlugins>): void
    destroy: () => void
  }
  ```

- **Parameters**

  - `node` — Element supplied by the action.
  - `options` — Current recognizer settings and callbacks.

- **Returns**

  Gesture controls and action hooks for updates and unmount. If `action.update` fails to install a replacement manager, the previous binding keeps receiving input with its existing subscriptions and pending timers.

- **Example**

  ```ts
  import { gesture } from 'one-touch/svelte'
  const binding = gesture(document.body, { onTap: console.log })
  ```

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [GestureTarget](./dom-types.md#gesture-target) · [UseGestureOptions](./bindings.md#use-gesture-options) · [Package guide](../packages/svelte.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/svelte/src/core.ts)

## pluginGesture() {#plugin-gesture}

Bind only the registered plugins to a Svelte element.

- **Import** `one-touch/svelte`, `@one-touch/svelte`

- **Type**

  ```ts
  function pluginGesture<
    const TPlugins extends readonly PluginRegistration[],
    TRaw = unknown,
  >(
    node: GestureTarget,
    options: PluginGestureOptions<TPlugins, TRaw>,
  ): {
    gesture: GestureBinding<TRaw, TPlugins, false>['gesture']
    update: (value: PluginGestureOptions<TPlugins, TRaw>) => void
    destroy: () => void
  }
  ```

- **Parameters**

  - `node` — Element supplied by the action.
  - `options` — Current recognizer settings and callbacks.

- **Returns**

  Gesture controls and action hooks for updates and unmount. If `action.update` fails to install a replacement manager, the previous binding keeps receiving input with its existing subscriptions and pending timers.

- **Example**

  ```ts
  import { createTap } from 'one-touch/recognizers'
  import { pluginGesture } from 'one-touch/svelte'
  const binding = pluginGesture(document.body, {
    plugins: [createTap()],
    onTap: console.log,
  })
  ```

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [GestureTarget](./dom-types.md#gesture-target) · [PluginGestureOptions](./bindings.md#plugin-gesture-options) · [Package guide](../packages/svelte.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/svelte/src/core.ts)
