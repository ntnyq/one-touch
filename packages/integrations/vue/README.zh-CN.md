<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/vue</h1>

<p align="center">通过组合式函数或指令在 Vue 中绑定手势。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/vue"><img src="https://img.shields.io/npm/v/@one-touch/vue.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/vue"><img src="https://img.shields.io/npm/dy/@one-touch/vue.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/vue">API 参考</a>
</p>

## 安装

```sh
pnpm add @one-touch/vue
```

需要 Vue 3.3 及以上的 3.x 版本。

## 用法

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

组件卸载时自动清理手势会话。按需注册识别器时，向 `usePluginGesture` 传入引用稳定的 `plugins` 元组。

## 指令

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

绑定使用 `Object.is` 比较普通插件配置对象的第一层字段。更新嵌套对象或数组时请传入新引用。原地修改嵌套值会保留当前安装的插件。

组合式函数和 `v-gesture` 跟踪绑定过程中读取的响应式字段，跳过对插件数据的递归遍历。

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
