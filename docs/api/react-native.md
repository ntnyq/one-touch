---
outline: 2
pageClass: api-detail
---

# React Native {#overview}

## createNativeTouchHandlers() {#create-native-touch-handlers}

Forward View touch props to an existing session without claiming the responder.

- **Import** `one-touch/react-native`, `@one-touch/react-native`

- **Type**

  ```ts
  function createNativeTouchHandlers<TRaw>(gesture: GestureInstance<TRaw>): {
    onTouchStart: (
      event: TRaw & NativeTouchEvent,
    ) => GestureFrame<TRaw> | undefined
    onTouchMove: (
      event: TRaw & NativeTouchEvent,
    ) => GestureFrame<TRaw> | undefined
    onTouchEnd: (
      event: TRaw & NativeTouchEvent,
    ) => GestureFrame<TRaw> | undefined
    onTouchCancel: (
      event: TRaw & NativeTouchEvent,
    ) => GestureFrame<TRaw> | undefined
  }
  ```

- **Parameters**

  - `gesture` — Caller-owned session.

- **Returns**

  Props for a React Native View.

- **Example**

  ```ts
  import { createGesture } from 'one-touch'
  import { createNativeTouchHandlers } from 'one-touch/react-native'
  const gesture = createGesture()
  const handlers = createNativeTouchHandlers(gesture)
  gesture.destroy()
  ```

- **See also**

  [NativeTouchEvent](./react-native.md#native-touch-event) · [GestureFrame](./core.md#gesture-frame) · [Package guide](../packages/react-native.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/react-native/src/handlers.ts)

## useNativeGesture() {#use-native-gesture}

Bind a preset and optional recognizers to a mounted React Native View.

- **Import** `one-touch/react-native`, `@one-touch/react-native`

- **Type**

  ```ts
  function useNativeGesture<
    const TPlugins extends readonly PluginRegistration[] = readonly [],
    const TOnly extends NonNullable<GestureOptions['only']> = NonNullable<
      GestureOptions['only']
    >,
  >(
    options?: GestureOptions<NativeTouchEvent, TPlugins, TOnly>,
  ): {
    gesture: GestureBinding<NativeTouchEvent, TPlugins, true, TOnly>['gesture']
    handlers: ReturnType<typeof createNativeTouchHandlers<NativeTouchEvent>>
  }
  ```

- **Parameters**

  - `options` — Recognizers, settings and current callbacks.

- **Returns**

  Stable touch props and session controls, disposed on unmount.

  Select built-ins with `only: ['pan', 'tap']`. Omit `only` for all nine or pass `[]` for just the appended plugins. Select `tap` for single and double taps. Array order does not change dispatch order. An equivalent set of names preserves active contacts and timers. Adding or removing a name rebuilds the manager. Use an inline array or `as const` for precise event and option types.

- **Example**

  ```ts
  import { useNativeGesture } from 'one-touch/react-native'
  function useSurface() {
    return useNativeGesture({ onTap: frame => console.log(frame.center) })
      .handlers
  }
  ```

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [NativeTouchEvent](./react-native.md#native-touch-event) · [Package guide](../packages/react-native.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/react-native/src/core.ts)

## NativeTouchEvent {#native-touch-event}

Structural subset of a React Native GestureResponderEvent.

- **Import** `one-touch/react-native`, `@one-touch/react-native`

- **Type**

  ```ts
  interface NativeTouchEvent {
    readonly nativeEvent: {
      readonly timestamp: number
      readonly touches: readonly NativeContact[]
      readonly changedTouches: readonly NativeContact[]
    }
  }
  ```

- **Members**

  - `nativeEvent` Touch snapshot supplied to a View callback.

- **Example**

  ```ts
  import type { NativeTouchEvent } from 'one-touch/react-native'

  type Payload = NativeTouchEvent['nativeEvent']
  ```

- **See also**

  [Package guide](../packages/react-native.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/react-native/src/handlers.ts)
