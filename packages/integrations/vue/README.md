<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/vue</h1>

<p align="center">Bind gestures in Vue with composables or a directive.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/vue"><img src="https://img.shields.io/npm/v/@one-touch/vue.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/vue"><img src="https://img.shields.io/npm/dy/@one-touch/vue.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/vue">API Reference</a>
</p>

## Installation

```sh
pnpm add @one-touch/vue
```

Requires Vue 3.3 or later in the 3.x series.

## Usage

To bind an element with default settings, call `useGesture({ target: surface })`. The target accepts an element, a template ref or a getter. A value of `null` or `undefined` detaches the element.

```vue
<script setup lang="ts">
import { useGesture } from '@one-touch/vue'
import { ref, shallowRef } from 'vue'

const surface = shallowRef<HTMLElement | null>(null)
let committed = 0
const x = ref(0)
const { gesture } = useGesture({
  target: surface,
  touchAction: 'pan-y',
  onPan: ({ movement }) => (x.value = committed + movement.x),
  onPanEnd({ movement }) {
    committed += movement.x
    x.value = committed
  },
  onPanCancel: () => (x.value = committed),
})
</script>

<template>
  <div ref="surface">Horizontal offset {{ x }}</div>
  <button @click="gesture.cancel()">Cancel</button>
</template>
```

The component cleans up on unmount. To select recognizers, pass a stable tuple to `usePluginGesture({ plugins, target: surface })`. Both composables accept a value, ref or getter for the options and the target.

## Directive

```vue
<script setup lang="ts">
import { vGesture } from '@one-touch/vue'
import type { UseGestureOptions } from '@one-touch/vue'

const options: UseGestureOptions = {
  onLongPress: frame => console.log(frame.center),
}
</script>

<template>
  <div v-gesture="options">Press and hold</div>
</template>
```

Bindings compare plain plugin options by their first-level fields using `Object.is`. For an explicit tap registration, bindings also compare `options.tap.doubleTap.interval` and `distance` by value. Replace other nested objects and arrays with new references to apply changes.

Composables and `v-gesture` track reactive fields read during binding. They skip recursive traversal of plugin data.

## Browser input policy

`pointerTypes` filters devices on press, e.g. `['touch', 'pen']`. Omit for all devices or pass an empty array to disable contact input. Touch Events count as `touch`. `preventClick: true` requires a manager with `pan` and intercepts the next pointer click in capture after `panEnd`. A new press clears the guard. Keyboard clicks remain available. `preventContextMenu: true` prevents the default menu on the surface. Both flags default to false. Pass `signal` to detach with `AbortController.abort()`. An already aborted signal skips installation.

Pass browser options at the top level. Policy changes rebind the element. Equivalent device lists preserve the current session.

## Input filtering and boundary cancellation

`buttons` accepts a mouse button mask from 0 to 31. Primary is 1 (default), secondary 2, middle 4, back 8 and forward 16. Use 3 for either primary or secondary, or 0 to exclude mice. Use `preventContextMenu: true` for secondary-button drags to keep the browser menu from interrupting them. A move with no allowed button held cancels the session.

`ignore` accepts a CSS selector such as `'button, input'` or a predicate receiving the native event. It skips presses on matching descendants and their children or when the predicate returns `true`. The check runs once per press. Later moves, releases and cancellations from ignored contacts are skipped. `cancelOnLeave` defaults to false. Enable it to cancel the entire session, including pending holds, when a tracked contact moves or lifts outside the target's `getBoundingClientRect()`. Edges are inclusive. The check uses client coordinates before mapping.

## Plugin registration order

Explicit bindings read plugin settings from `options[name]`. Browser policies stay at the top level. For example, `buttons: 1` filters pointer input while `options.buttons` configures a plugin named `buttons`. Equivalent settings and callback changes preserve active gestures.

The default preset takes built-in settings such as `pan` at the top level. Only additional plugins belong in `options`, for example `{ plugins: [edge], pan: { threshold: 8 }, options: { edge: { width: 32 } } }`.

Select built-ins with `only: ['pan', 'tap']`. Omit `only` for all nine or pass `[]` for just the appended plugins. Select `tap` for single and double taps. Array order does not change dispatch order. An equivalent set of names preserves active contacts and timers. Adding or removing a name rebuilds the manager. Use an inline array or `as const` for precise event and option types.

`useGesture` checks `plugins` after the selected built-ins. Refer to these providers by name, such as `requires: ['tap']`. `usePluginGesture` checks only the supplied tuple. Required providers and any installed optional providers must precede their consumers. Pass an inline tuple or preserve it with `as const`. TypeScript checks event names and generated callbacks across the tuple, including any preset plugins. The manager checks dynamic arrays and object identity before setup.

Use `binding.gesture` to access the session. Registered plugins determine the event names and payloads for `subscribe(name, listener)` and `once(name, listener)`. Both return an unsubscribe function. Access typed extensions by plugin name, for example `binding.gesture.extensions.tap?.hasPendingTap()` with the preset. For explicit annotations use `GestureBinding<TRaw, typeof plugins>` with the preset and `GestureBinding<TRaw, typeof plugins, false>` for the supplied tuple alone.

Call `getPlugins()`, `getDependencyGraph()` and `getPluginOptions(name)` on `binding.gesture` to inspect the current manager. They return `undefined` before mount and after disposal. A failed replacement keeps the previous snapshots available.

Subscriptions can start before mount and survive manager replacement. `once` removes its listener before the first call. Unmount clears subscriptions. Extension entries are `undefined` before mount, while their plugin is absent and after unmount. Read them again after a successful rebuild. If plugin installation fails, the binding rethrows the original error. While the component stays mounted, the previous manager retains its contacts, callbacks, subscriptions and timer deadlines.

Call `gesture.disable(name)` or `gesture.enable(name)` for one plugin. Call `gesture.disable()` to cancel the current session and clear pending tasks. After `gesture.enable()`, input starts with a new press. Replacing the manager preserves each plugin’s enabled state. After mount, call `gesture.updateOptions(patch)` with registered option keys, for example `gesture.updateOptions({ pan: { threshold: 8 } })` with the preset. Changed settings cancel the gesture and reinstall plugins while retaining subscriptions. Patches affect only the current manager and are ignored before mount. Keep persistent changes in framework options.

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
