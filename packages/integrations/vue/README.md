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

```vue
<script setup lang="ts">
import { useGesture } from '@one-touch/vue'
import { ref, shallowRef } from 'vue'

const surface = shallowRef<HTMLElement | null>(null)
let committed = 0
const x = ref(0)
const { gesture } = useGesture(
  {
    touchAction: 'pan-y',
    onPan: ({ movement }) => (x.value = committed + movement.x),
    onPanEnd({ movement }) {
      committed += movement.x
      x.value = committed
    },
    onPanCancel: () => (x.value = committed),
  },
  surface,
)
</script>

<template>
  <div ref="surface">Horizontal offset {{ x }}</div>
  <button @click="gesture.cancel()">Cancel</button>
</template>
```

The component cleans up on unmount. To select recognizers, pass a stable `plugins` tuple to `usePluginGesture`.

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

Bindings compare plain plugin options by their first-level fields using `Object.is`. Replace nested objects and arrays with new references to apply changes. Editing a nested value in place keeps the current installation.

Composables and `v-gesture` track reactive fields read during binding. They skip recursive traversal of plugin data.

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
