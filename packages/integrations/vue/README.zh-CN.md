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

只需指定元素时，调用 `useGesture({ target: surface })`。`target` 支持元素、模板引用或 getter。目标变为 `null` 或 `undefined` 时解除绑定。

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

组件卸载时自动清理手势会话。按需注册识别器时，调用 `usePluginGesture({ plugins, target: surface })`，保持插件元组引用稳定。两个组合式函数的配置和目标均支持普通值、ref 或 getter。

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

绑定使用 `Object.is` 比较普通插件配置对象的第一层字段。显式注册 `tap` 时，绑定还会分别比较 `options.tap.doubleTap` 下的 `interval` 和 `distance`。更新其他嵌套对象或数组时请传入新引用。

组合式函数和 `v-gesture` 跟踪绑定过程中读取的响应式字段，跳过对插件数据的递归遍历。

## 浏览器输入策略

`pointerTypes` 按按下时的设备类型过滤，例如 `['touch', 'pen']`。省略时接受所有设备，空数组禁用触点输入。Touch Events 回退按 `touch` 处理。`preventClick: true` 需要注册了 `pan` 的管理器，在 `panEnd` 后捕获并拦截下一次指针点击。新按下会清除拦截标记，键盘点击保留。`preventContextMenu: true` 阻止目标上的默认菜单。两项默认关闭。传入 `signal` 后，调用 `AbortController.abort()` 会解绑；已中止的信号跳过绑定。

浏览器选项直接传给绑定。更改策略会重新绑定元素，等值的设备列表保留当前会话。

## 输入过滤与移出取消

`buttons` 是允许的鼠标按键位掩码，范围为 0 到 31。主键为 1（默认），次键为 2，中键为 4，后退和前进键分别为 8 和 16。设为 3 可接受主键或次键，0 禁用鼠标。使用次键拖动时，设置 `preventContextMenu: true` 避免浏览器菜单中断拖动。移动时允许的按键全部松开会取消会话。

`ignore` 接受 CSS 选择器（例如 `'button, input'`）或接收原始事件的判断函数。仅在按下时检查。目标匹配选择器或判断函数返回 `true` 时，忽略该触点及其后续的移动、抬起和取消。`cancelOnLeave` 默认关闭。开启后，移动或抬起时任一参与触点超出目标的 `getBoundingClientRect()` 会取消整个会话，包括待触发的长按。边界上的点仍有效，检查使用坐标映射前的浏览器坐标。

## 插件注册顺序

显式插件绑定从 `options[name]` 读取插件配置。浏览器策略保留在顶层。例如，`buttons: 1` 筛选指针输入，`options.buttons` 配置名为 `buttons` 的插件。传入等价配置或更换回调时保留当前手势。

默认预设通过顶层字段配置内置手势。`options` 只配置追加的插件，例如 `{ plugins: [edge], pan: { threshold: 8 }, options: { edge: { width: 32 } } }`。

通过 `only: ['pan', 'tap']` 选择内置识别器。省略 `only` 时安装全部九个，传入 `[]` 时仅安装追加的插件。选择 `tap` 即可监听单击和双击。名称顺序不影响派发顺序。 替换为相同名称集合会保留活动会话和定时器。增删名称会重建管理器。使用内联数组或 `as const` 保留事件和配置的类型推导。

`useGesture` 将 `plugins` 排在选中的内置插件之后校验。按名称引用内置插件，例如 `requires: ['tap']`。`usePluginGesture` 仅校验显式传入的插件元组。必需依赖和已安装的可选依赖都须先于使用方注册。直接传入数组字面量，或用 `as const` 保留元组。TypeScript 会检查整个元组中的事件名与回调名冲突，包括预设内置插件。管理器在执行 `setup` 前校验动态数组和插件对象引用。

通过 `binding.gesture` 访问手势实例。`subscribe(name, listener)` 和 `once(name, listener)` 根据已注册的插件推导事件名和载荷，均返回取消订阅函数。`extensions` 按插件名推导扩展，例如预设中的 `binding.gesture.extensions.tap?.hasPendingTap()`。需要显式标注时，预设使用 `GestureBinding<TRaw, typeof plugins>`，仅注册指定插件时使用 `GestureBinding<TRaw, typeof plugins, false>`。

在 `binding.gesture` 上调用 `getPlugins()`、`getDependencyGraph()` 和 `getPluginOptions(name)` 查询当前管理器。挂载前和卸载后返回 `undefined`，重建失败后仍可查询原管理器。

挂载前可以订阅。配置变更重建管理器时保留订阅，`once` 在首次调用前移除监听器。卸载时清除订阅。挂载前、插件缺席或卸载后，对应扩展为 `undefined`。重建成功后请重新读取扩展。若新插件安装失败，绑定会抛出原始异常。组件仍挂载时，原实例的触点、回调、订阅和定时器保持有效。

调用 `gesture.disable(name)` 或 `gesture.enable(name)` 控制单个插件。`gesture.disable()` 会取消当前会话并清理待执行任务。`gesture.enable()` 从下一次按下开始接收输入。管理器重建后保留各插件的启用状态。挂载后调用 `gesture.updateOptions(patch)` 按插件名更新配置，例如预设支持 `gesture.updateOptions({ pan: { threshold: 8 } })`。配置变化会取消当前手势并重新安装插件，保留订阅。补丁仅作用于当前管理器，未挂载时忽略。需要跨重建保留的配置请写入框架选项。

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
