# Vue 组合式函数与指令

在 Vue 3.3 及以上的 Vue 3 项目中安装 `one-touch`，从 `one-touch/vue` 导入。也可以单独安装并导入 `@one-touch/vue`。

`vGesture` 挂载失败时会释放控制器并重新抛出挂载异常。卸载时即使插件清理抛错，也会移除指令绑定。组合式函数在作用域销毁时同步清除元素引用。

## 导出

以下成员可从 `@one-touch/vue` 或 `one-touch/vue` 导入。

- **函数** [`useGesture`](../api/vue.md#use-gesture)、[`usePluginGesture`](../api/vue.md#use-plugin-gesture)
- **指令** [`vGesture`](../api/vue.md#v-gesture)
- **类型** [`UseGestureOptions`](../api/vue.md#use-gesture-options)、[`PluginGestureOptions`](../api/vue.md#plugin-gesture-options)、[`GestureBinding`](../api/vue.md#gesture-binding)

`useGesture()` 也支持无参调用。返回值中的 `GestureBinding.ref` 可用作 Vue 模板引用，传入 `null` 或非元素组件实例时解除绑定。

## useGesture

在 `setup` 中为每个交互区域调用一次 `useGesture(options)`。下面的组件允许水平拖动，浏览器仍可纵向滚动。

```vue
<script setup lang="ts">
import { useGesture } from 'one-touch/vue'
import { ref, shallowRef } from 'vue'

const surface = shallowRef<HTMLElement | null>(null)
let committed = 0
const x = ref(0)
const { gesture } = useGesture({
  target: surface,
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
})
</script>

<template>
  <div ref="surface">水平位移 {{ x }}</div>
  <button @click="gesture.cancel()">取消</button>
</template>
```

只需指定元素时，调用 `useGesture({ target: surface })`。`target` 支持元素、模板引用或 getter。目标变为 `null` 或 `undefined` 时解除绑定。配置对象本身也支持 ref 或 getter。目标替换时，旧元素解除绑定并恢复原来的 `touch-action`。也可以省略 `target` 字段，使用返回的回调引用，例如 `const { ref: bind } = useGesture(options)` 配合 `<div :ref="bind" />`。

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

绑定使用 `Object.is` 比较普通插件配置对象的第一层字段。显式注册 `tap` 时，绑定还会分别比较 `options.tap.doubleTap` 下的 `interval` 和 `distance`。更新其他嵌套对象或数组时请传入新引用。

组合式函数和 `v-gesture` 跟踪绑定过程中读取的响应式字段，跳过对插件数据的递归遍历。

更换回调、调整选项字段顺序或用新数组按原顺序传入相同插件实例时，保留触点和计时器。替换 `mapPoint`、插件实例或阈值时，绑定会静默重建管理器。插件和规则的顺序参与比较。切换浏览器目标会静默重置旧绑定。需要回滚界面时，在解绑前调用 `gesture.cancel()`。

## 按需注册识别器

React 和 Vue 的 `useGesture` 使用默认预设。用 `usePluginGesture` 按需注册时，传入引用稳定的 `plugins` 元组。`PluginGestureOptions` 根据元组推导回调和组合规则名称。按默认阈值，仅注册 Tap 时移动 9 px 仍可触发点击。加入 Pan 后，中间移动事件可使点击失效。

```ts
import { createTap } from 'one-touch/recognizers'
import { usePluginGesture } from 'one-touch/vue'

const plugins = [createTap()] as const

export function useTapSurface(surface: HTMLElement) {
  return usePluginGesture({
    target: surface,
    plugins,
    onTap: event => console.log(event.center),
  })
}
```

只更新回调时复用插件实例可保留活动触点。替换插件或改变顺序会重建管理器并清理定时器。重复名称会在安装时抛错。每次挂载独立维护状态。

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

在 `binding.gesture` 上调用 `getPlugins()`、`getDependencyGraph()` 和 `getPluginOptions(name)` 查询当前管理器。挂载前和卸载后返回 `undefined`，重建失败后仍可查询原管理器。 [查询示例](../develop/plugin-api.md#binding-inspection)

挂载前可以订阅。配置变更重建管理器时保留订阅，`once` 在首次调用前移除监听器。卸载时清除订阅。挂载前、插件缺席或卸载后，对应扩展为 `undefined`。重建成功后请重新读取扩展。若新插件安装失败，绑定会抛出原始异常。组件仍挂载时，原实例的触点、回调、订阅和定时器保持有效。

调用 `gesture.disable(name)` 或 `gesture.enable(name)` 控制单个插件。`gesture.disable()` 会取消当前会话并清理待执行任务。`gesture.enable()` 从下一次按下开始接收输入。管理器重建后保留各插件的启用状态。挂载后调用 `gesture.updateOptions(patch)` 按插件名更新配置，例如预设支持 `gesture.updateOptions({ pan: { threshold: 8 } })`。配置变化会取消当前手势并重新安装插件，保留订阅。补丁仅作用于当前管理器，未挂载时忽略。需要跨重建保留的配置请写入框架选项。
