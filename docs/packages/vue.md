# Vue composable and directive

Install `one-touch` in a Vue 3 project using Vue 3.3 or later and import from `one-touch/vue`. You can also install and import `@one-touch/vue` directly.

If `vGesture` fails to mount, it disposes the controller and rethrows the mount error. Unmount removes the directive binding even if plugin cleanup throws. Scoped composables also clear their element reference during disposal.

## Exports

Import these names from `@one-touch/vue` or `one-touch/vue`.

- **Functions** `useGesture`, `usePluginGesture`
- **Directive** `vGesture`
- **Types** `UseGestureOptions`, `PluginGestureOptions`, `GestureBinding`

`useGesture()` also works without arguments. Its `GestureBinding.ref` accepts Vue template refs and detaches on `null` or a non-element component instance.

## useGesture

Call `useGesture(options, target?)` once per surface inside `setup`. This component tracks horizontal drags while keeping vertical browser scrolling.

```vue
<script setup lang="ts">
import { useGesture } from 'one-touch/vue'
import { ref, shallowRef } from 'vue'

const surface = shallowRef<HTMLElement | null>(null)
let committed = 0
const x = ref(0)
const { gesture } = useGesture(
  {
    touchAction: 'pan-y',
    onPan({ movement }) {
      x.value = committed + movement.x
    },
    onPanEnd({ movement }) {
      committed += movement.x
      x.value = committed
    },
    onPanCancel() {
      x.value = committed
    },
  },
  surface,
)
</script>

<template>
  <div ref="surface">Horizontal offset {{ x }}</div>
  <button @click="gesture.cancel()">Cancel</button>
</template>
```

Options and targets accept plain values, refs or getters. Replacing the element removes its listeners and restores its original `touch-action`. To use a callback ref, omit the target and pair `const { ref: bind } = useGesture(options)` with `<div :ref="bind" />`.

## v-gesture

Import `vGesture` in `<script setup>` for a local directive. Several elements can share the same options while tracking contacts independently.

```vue
<script setup lang="ts">
import { vGesture } from 'one-touch/vue'
import type { UseGestureOptions } from 'one-touch/vue'

const options: UseGestureOptions = {
  onLongPress: frame => console.log(frame.center),
}
</script>

<template>
  <div v-gesture="options">Press and hold</div>
</template>
```

## Component events and cleanup

For Taro Vue and uni-app, bind the four callbacks from `useGesture(options).handlers` as shown in the [component example](miniprogram.md). Use one input source per surface. The directive targets browser elements.

The session starts on mount and ends on unmount or when its enclosing `effectScope` stops. Server rendering skips plugin setup. Updating callbacks preserves active gestures. Changing thresholds or [composition rules](../guide/composition.md) starts a fresh session. Call `gesture.cancel()` to clear pending events when hiding a page.

Create the recorder once in setup and pass `onInput: recorder.onInput` to `useGesture` or the directive. Save the capture before unmount. See [Recording, playback and debugging](devtools.md).

## Reactive coordinate mapping

Both `useGesture` and `vGesture` accept `mapPoint`. Reuse the mapper across reactive callback updates. Replacing the function clears active input. A stopped scope no longer forwards touches.

## Integration and upgrades

Use the app’s Vue 3.3+ runtime within the 3.x series. In a browser template, use the returned ref or `vGesture` on each surface to avoid duplicate input.

[Release checks and compatibility](../develop/release.md)

## Stable settings

Bindings compare plain plugin options by their first-level fields using `Object.is`. Replace nested objects and arrays with new references to apply changes. Editing a nested value in place keeps the current installation.

Composables and `v-gesture` track reactive fields read during binding. They skip recursive traversal of plugin data.

Changing callbacks, reordering option fields or creating a new array with the same plugin instances in the same order preserves contacts and timers. Replacing `mapPoint`, a plugin instance or a threshold silently reinstalls the manager. Plugin order and rule order matter. Switching browser targets silently resets the old binding. Call `gesture.cancel()` before detaching if the UI needs a rollback callback.

## Selecting recognizers

React and Vue expose `usePluginGesture` alongside `useGesture`. Pass a stable `plugins` tuple to install exactly those recognizers. `PluginGestureOptions` infers callbacks and rule names from the tuple. Tap alone accepts a 9 px move by default. Adding Pan can suppress the same tap.

```ts
import { createTap } from 'one-touch/recognizers'
import { usePluginGesture } from 'one-touch/vue'

const plugins = [createTap()] as const

export function useTapSurface() {
  return usePluginGesture({
    plugins,
    onTap: event => console.log(event.center),
  })
}
```

Reusing plugin instances preserves active contacts across callback updates. Replacing or reordering plugins rebuilds the manager and clears timers. Duplicate names fail at installation. Each mount owns its own state. For typed `extensions`, own a manager directly with `createManager`.
