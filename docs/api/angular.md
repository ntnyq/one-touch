---
outline: 2
pageClass: api-detail
---

# Angular {#overview}

## OneTouchDirective {#one-touch-directive}

Bind the preset to a template element and expose its controls as #surface="oneTouch".

- **Import** `one-touch/angular`, `@one-touch/angular`

- **Type**

  ```ts
  class OneTouchDirective {
    set oneTouch(value: UseGestureOptions | '' | null | undefined)
    readonly oneTouchTap: EventEmitter<Payload<'onTap'>>
    readonly oneTouchDoubleTap: EventEmitter<Payload<'onDoubleTap'>>
    readonly oneTouchLongPress: EventEmitter<Payload<'onLongPress'>>
    readonly oneTouchPan: EventEmitter<Payload<'onPan'>>
    readonly oneTouchSwipe: EventEmitter<Payload<'onSwipe'>>
    readonly oneTouchPinch: EventEmitter<Payload<'onPinch'>>
    readonly oneTouchRotate: EventEmitter<Payload<'onRotate'>>
    readonly binding: import('@one-touch/bindings').GestureBinding
  }
  ```

- **Members**

  - `oneTouch` Accept a static attribute or a bound preset configuration.
  - `oneTouchTap` Emit the same event as onTap.
  - `oneTouchDoubleTap` Emit the same event as onDoubleTap.
  - `oneTouchLongPress` Emit the same event as onLongPress.
  - `oneTouchPan` Emit the same event as onPan.
  - `oneTouchSwipe` Emit the same event as onSwipe.
  - `oneTouchPinch` Emit the same event as onPinch.
  - `oneTouchRotate` Emit the same event as onRotate.
  - `binding` Stable host controls shared by template listeners and configured callbacks.

- **Example**

  ```ts
  import { OneTouchDirective } from 'one-touch/angular'
  // Use this metadata on a standalone component with a count field.
  const metadata = {
    imports: [OneTouchDirective],
    template:
      '<button oneTouch (oneTouchTap)="count = count + 1">{{ count }}</button>',
  }
  ```

- **See also**

  [UseGestureOptions](./bindings.md#use-gesture-options) · [Package guide](../packages/angular.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/angular/src/directive.ts)

## injectGesture() {#inject-gesture}

Bind the preset and optional plugins to an Angular component or directive host.

- **Import** `one-touch/angular`, `@one-touch/angular`

- **Type**

  ```ts
  function injectGesture<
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

  Stable binding released when the host is destroyed.

  Select built-ins with `only: ['pan', 'tap']`. Omit `only` for all nine or pass `[]` for just the appended plugins. Select `tap` for single and double taps. Array order does not change dispatch order. An equivalent set of names preserves active contacts and timers. Adding or removing a name rebuilds the manager. Use an inline array or `as const` for precise event and option types.

- **Example**

  ```ts
  import { injectGesture } from 'one-touch/angular'
  // Call from a component or directive field initializer.
  export function injectTapSurface() {
    return injectGesture({ onTap: console.log })
  }
  ```

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [UseGestureOptions](./bindings.md#use-gesture-options) · [Package guide](../packages/angular.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/angular/src/core.ts)

## injectPluginGesture() {#inject-plugin-gesture}

Bind only the registered plugins to an Angular component or directive host.

- **Import** `one-touch/angular`, `@one-touch/angular`

- **Type**

  ```ts
  function injectPluginGesture<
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

  Stable binding released when the host is destroyed.

- **Example**

  ```ts
  import { injectPluginGesture } from 'one-touch/angular'
  import { createTap } from 'one-touch/recognizers'
  // Call from a component or directive field initializer.
  export function injectTapSurface() {
    return injectPluginGesture({ plugins: [createTap()], onTap: console.log })
  }
  ```

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [PluginGestureOptions](./bindings.md#plugin-gesture-options) · [Package guide](../packages/angular.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/angular/src/core.ts)
