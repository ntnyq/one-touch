# React Native

Install `one-touch` in a React Native app with React 18 or 19 and import from `one-touch/react-native`. You can also install and import `@one-touch/react-native` directly.

This touch binding runs on JavaScript. For UI-thread pan, pinch and rotation, use `createReanimatedAdapter` from `one-touch/react-native-reanimated`. [React Native Reanimated](react-native-reanimated.md)

## Exports

- **Functions** [`createNativeTouchHandlers`](../api/react-native.md#create-native-touch-handlers), [`useNativeGesture`](../api/react-native.md#use-native-gesture)
- **Types** [`NativeTouchEvent`](../api/react-native.md#native-touch-event)

## View binding

Call `useNativeGesture` in your component and spread `handlers` on `<View {...handlers} />`. Handlers read `nativeEvent.timestamp`, `touches` and `changedTouches`, use root-relative `pageX` and `pageY`, and preserve the wrapper as `rawEvent`. Pass `mapPoint` for local coordinates.

```tsx
import { useNativeGesture } from 'one-touch/react-native'
import { createLongPressZoom } from 'one-touch/recognizers'
import { View } from 'react-native'

const plugins = [createLongPressZoom()] as const

export function PhotoSurface() {
  const { handlers } = useNativeGesture({
    plugins,
    onLongPressZoom: event => console.log(event.scale, event.origin),
  })
  return (
    <View
      style={{ flex: 1 }}
      {...handlers}
    />
  )
}
```

Forward the original event to `onTouchCancel` with canceled contacts in `nativeEvent.changedTouches` and remaining contacts in `touches`. Cancellation ends the session by default. Set `pointerCancel: 'contact'` to retain other contacts. To resume dragging, also set `pan: { resumeAfterMultiTouch: true }`. The pan threshold is measured from the surviving finger’s current position.

Keep plugin references stable. Callback changes preserve the session. Configuration changes recreate it. Call `gesture.cancel()` when hiding a screen. The hook cleans up on unmount. The four touch props leave responder ownership and scrolling to the host.

For an existing session, call `createNativeTouchHandlers(gesture)` and destroy the session yourself. Bind one set of handlers per view.

## Plugin registration order

The default preset takes built-in settings such as `pan` at the top level. Only additional plugins belong in `options`, for example `{ plugins: [edge], pan: { threshold: 8 }, options: { edge: { width: 32 } } }`.

Select built-ins with `only: ['pan', 'tap']`. Omit `only` for all nine or pass `[]` for just the appended plugins. Select `tap` for single and double taps. Array order does not change dispatch order. An equivalent set of names preserves active contacts and timers. Adding or removing a name rebuilds the manager. Use an inline array or `as const` for precise event and option types.

`useNativeGesture` checks `plugins` after the selected built-ins. Refer to these providers by name, such as `requires: ['tap']`. Required providers and any installed optional providers must precede their consumers. Pass an inline tuple or preserve it with `as const`. TypeScript checks event names and generated callbacks across the tuple, including any preset plugins. The manager checks dynamic arrays and object identity before setup.

Use `binding.gesture` to access the session. Registered plugins determine the event names and payloads for `subscribe(name, listener)` and `once(name, listener)`. Both return an unsubscribe function. Access typed extensions by plugin name, for example `binding.gesture.extensions.tap?.hasPendingTap()` with the preset.

Call `getPlugins()`, `getDependencyGraph()` and `getPluginOptions(name)` on `binding.gesture` to inspect the current manager. They return `undefined` before mount and after disposal. A failed replacement keeps the previous snapshots available. [Query example](../develop/plugin-api.md#binding-inspection)

Subscriptions can start before mount and survive manager replacement. `once` removes its listener before the first call. Unmount clears subscriptions. Extension entries are `undefined` before mount, while their plugin is absent and after unmount. Read them again after a successful rebuild. If plugin installation fails, the binding rethrows the original error. While the component stays mounted, the previous manager retains its contacts, callbacks, subscriptions and timer deadlines.

Call `gesture.disable(name)` or `gesture.enable(name)` for one plugin. Call `gesture.disable()` to cancel the current session and clear pending tasks. After `gesture.enable()`, input starts with a new press. Replacing the manager preserves each plugin’s enabled state. After mount, call `gesture.updateOptions(patch)` with registered option keys, for example `gesture.updateOptions({ pan: { threshold: 8 } })` with the preset. Changed settings cancel the gesture and reinstall plugins while retaining subscriptions. Patches affect only the current manager and are ignored before mount. Keep persistent changes in framework options.
