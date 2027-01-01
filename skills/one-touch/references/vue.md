# Vue

Use Vue 3.3+ in the 3.x series. Copy [the SFC](../examples/vue.vue) into the app and import it under a component name such as `DragSurface`. It restores the last committed offset on interruption.

Call `useGesture` from `one-touch/vue` in setup. Pass a template ref with `useGesture({ target: surface })`. Alternatively, omit `target` and assign the returned `ref` to `:ref`. For independent browser elements sharing settings, import `vGesture` in script setup and use `v-gesture="options"` on each element.

Options and targets accept values, refs or getters. Replacing an element detaches the old binding. Callback updates preserve active input. Keep `mapPoint` and plugin identities stable. Threshold or rule changes restart the session. Unmount and effect scope disposal clear listeners and timers.

Composables and `v-gesture` track reactive fields read during binding. They skip recursive traversal of plugin data. Explicit tap bindings track `options.tap.doubleTap.interval` and `distance` individually. Replace other nested settings with new object or array references.

## Cancel a pending hold

Save this as a Vue single-file component. Hold the surface for 500 ms to increment the counter. Focus the surface and press Escape while holding to cancel the pending action.

```vue
<script setup lang="ts">
import { useGesture } from 'one-touch/vue'
import { ref, shallowRef } from 'vue'

const surface = shallowRef<HTMLElement | null>(null)
const holds = ref(0)
const { gesture } = useGesture({
  target: surface,
  longPress: { delay: 500 },
  onLongPress() {
    holds.value += 1
  },
})
</script>

<template>
  <div
    ref="surface"
    tabindex="0"
    @keydown.esc="gesture.cancel()"
  >
    Holds: {{ holds }}
  </div>
</template>
```

## Taro Vue and uni-app

Use `const { handlers, gesture } = useGesture(options)` without a DOM target. Forward all four phases.

```wxml
<view
  @touchstart="handlers.onTouchStart"
  @touchmove="handlers.onTouchMove"
  @touchend="handlers.onTouchEnd"
  @touchcancel="handlers.onTouchCancel"
>Drag here</view>
```

Register `useDidHide(() => gesture.cancel())` from `@tarojs/taro` or `onHide(() => gesture.cancel())` from `@dcloudio/uni-app` in the page. Hiding can leave the component mounted.

## uni-app x

For native UTS, check whether the installed `@one-touch/miniprogram` ships `native.uts`. Copy it beside the page, import `NativeGesture` from `./native.uts` and construct it once with a motion callback. Forward each phase and original touch event to `gesture.feed(phase, event)`. Cancel on hide and destroy on unload.

For uni-app x with the JavaScript preset, keep the manager in a local WebView. Forward serializable UTS snapshots with both touch lists, stable IDs, client coordinates, phase and millisecond timestamp in order. Forward hide as cancellation. See [custom input](platforms.md) for the event shape.

Changing callbacks, reordering option fields or creating a new array with the same plugin instances in the same order preserves contacts and timers. Replacing `mapPoint`, a plugin instance or a threshold silently reinstalls the manager. Plugin order and rule order matter. A failed plugin installation leaves the previous session and its timer deadlines intact while the component stays mounted. Handle the error through the framework. Unmount still disposes the binding. Switching browser targets silently resets the old binding. Call `gesture.cancel()` before detaching if the UI needs a rollback callback.

Import `usePluginGesture` from `one-touch/vue` and `createTap` from `one-touch/recognizers`. Define `const plugins = [createTap()] as const` outside render and call `usePluginGesture({ plugins, target: surface, onTap: event => console.log(event.center) })`. Tap alone can accept a 9 px move that Pan would suppress. Replacing plugins clears the session.
