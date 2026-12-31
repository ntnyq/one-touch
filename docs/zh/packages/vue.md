# Vue 组合式函数与指令

在 Vue 3.3 及以上的 Vue 3 项目中安装 `one-touch`，从 `one-touch/vue` 导入。也可以单独安装并导入 `@one-touch/vue`。

`vGesture` 挂载失败时会释放控制器并重新抛出挂载异常。卸载时即使插件清理抛错，也会移除指令绑定。组合式函数在作用域销毁时同步清除元素引用。

## 导出

以下成员可从 `@one-touch/vue` 或 `one-touch/vue` 导入。

- **函数** `useGesture`、`usePluginGesture`
- **指令** `vGesture`
- **类型** `UseGestureOptions`、`PluginGestureOptions`、`GestureBinding`

`useGesture()` 也支持无参调用。返回值中的 `GestureBinding.ref` 可用作 Vue 模板引用，传入 `null` 或非元素组件实例时解除绑定。

## useGesture

在 `setup` 中为每个交互区域调用一次 `useGesture(options, target?)`。下面的组件允许水平拖动，浏览器仍可纵向滚动。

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
  <div ref="surface">水平位移 {{ x }}</div>
  <button @click="gesture.cancel()">取消</button>
</template>
```

配置和目标均可传入普通值、ref 或 getter。目标替换时，旧元素解除绑定并恢复原来的 `touch-action`。也可以省略第二个参数，使用返回的回调引用，例如 `const { ref: bind } = useGesture(options)` 配合 `<div :ref="bind" />`。

## v-gesture

只需要监听元素手势时，在 `<script setup>` 中导入 `vGesture` 即可使用局部指令。多个元素可以共享配置，每个元素独立跟踪触点。

```vue
<script setup lang="ts">
import { vGesture } from 'one-touch/vue'
import type { UseGestureOptions } from 'one-touch/vue'

const options: UseGestureOptions = {
  onLongPress: frame => console.log(frame.center),
}
</script>

<template>
  <div v-gesture="options">长按此处</div>
</template>
```

## 组件事件与清理

Taro Vue 和 uni-app 使用 `useGesture(options)` 返回的 `handlers`，分别绑定四个触摸事件，见[组件示例](miniprogram.md)。同一区域只选择一种输入方式。指令用于浏览器元素。

组件挂载后创建会话，卸载或停止所在的 `effectScope` 时销毁会话。服务端渲染跳过插件初始化。更新回调保留当前手势，修改阈值或[组合规则](../guide/composition.md)会重新创建会话。页面仅隐藏时，可调用 `gesture.cancel()` 取消待发事件。

在 setup 中创建一次录制器，把 `onInput: recorder.onInput` 传给 `useGesture` 或指令，在卸载前保存轨迹。 详见[录制、回放与调试](devtools.md)。

## 响应式坐标映射

`useGesture` 和 `vGesture` 都接受 `mapPoint`。响应式更新回调时复用映射函数。替换函数会清理活动输入，作用域停止后处理器停止转发。

## 接入与升级

使用应用已安装的 Vue 3.3 及以上的 3.x 版本。浏览器模板中，每个交互区域在返回的 ref 与 `vGesture` 之间选择一种绑定方式，避免重复输入。

[发布检查与兼容性](../develop/release.md)

## 配置稳定性

绑定使用 `Object.is` 比较普通插件配置对象的第一层字段。更新嵌套对象或数组时请传入新引用。原地修改嵌套值会保留当前安装的插件。

组合式函数和 `v-gesture` 跟踪绑定过程中读取的响应式字段，跳过对插件数据的递归遍历。

更换回调、调整选项字段顺序或用新数组按原顺序传入相同插件实例时，保留触点和计时器。替换 `mapPoint`、插件实例或阈值时，绑定会静默重建管理器。插件和规则的顺序参与比较。切换浏览器目标会静默重置旧绑定。需要回滚界面时，在解绑前调用 `gesture.cancel()`。

## 按需注册识别器

React 和 Vue 的 `useGesture` 使用默认预设。用 `usePluginGesture` 按需注册时，传入引用稳定的 `plugins` 元组。`PluginGestureOptions` 根据元组推导回调和组合规则名称。按默认阈值，仅注册 Tap 时移动 9 px 仍可触发点击。加入 Pan 后，中间移动事件可使点击失效。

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

只更新回调时复用插件实例可保留活动触点。替换插件或改变顺序会重建管理器并清理定时器。重复名称会在安装时抛错。每次挂载独立维护状态。需要访问有类型推导的 `extensions` 时，直接使用 `createManager` 管理实例。
