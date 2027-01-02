<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/react-native</h1>

<p align="center">Handle multi-touch gestures on React Native views.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/react-native"><img src="https://img.shields.io/npm/v/@one-touch/react-native.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/react-native"><img src="https://img.shields.io/npm/dy/@one-touch/react-native.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/react-native">API Reference</a>
</p>

This touch binding runs on JavaScript. For UI-thread pan, pinch and rotation, use `createReanimatedAdapter` from `one-touch/react-native-reanimated`. [React Native Reanimated](https://one-touch.ntnyq.dev/packages/react-native-reanimated)

## Installation

```sh
pnpm add @one-touch/react-native @one-touch/recognizers
```

## Usage

Call the hook below in your component and spread `handlers` on `<View {...handlers} />`. Handlers read `nativeEvent.timestamp`, `touches` and `changedTouches`, use root-relative `pageX` and `pageY`, and preserve the wrapper as `rawEvent`. Pass `mapPoint` for local coordinates.

```ts
import { useNativeGesture } from '@one-touch/react-native'
import { createLongPressZoom } from '@one-touch/recognizers'

const plugins = [createLongPressZoom()] as const

export function usePhoto() {
  return useNativeGesture({
    plugins,
    onLongPressZoom: event => console.log(event.scale, event.origin),
  })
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

Call `getPlugins()`, `getDependencyGraph()` and `getPluginOptions(name)` on `binding.gesture` to inspect the current manager. They return `undefined` before mount and after disposal. A failed replacement keeps the previous snapshots available.

Subscriptions can start before mount and survive manager replacement. `once` removes its listener before the first call. Unmount clears subscriptions. Extension entries are `undefined` before mount, while their plugin is absent and after unmount. Read them again after a successful rebuild. If plugin installation fails, the binding rethrows the original error. While the component stays mounted, the previous manager retains its contacts, callbacks, subscriptions and timer deadlines.

Call `gesture.disable(name)` or `gesture.enable(name)` for one plugin. Call `gesture.disable()` to cancel the current session and clear pending tasks. After `gesture.enable()`, input starts with a new press. Replacing the manager preserves each plugin’s enabled state. After mount, call `gesture.updateOptions(patch)` with registered option keys, for example `gesture.updateOptions({ pan: { threshold: 8 } })` with the preset. Changed settings cancel the gesture and reinstall plugins while retaining subscriptions. Patches affect only the current manager and are ignored before mount. Keep persistent changes in framework options.

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
