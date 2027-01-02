<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/react-native</h1>

<p align="center">在 React Native 视图中处理多点触摸。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/react-native"><img src="https://img.shields.io/npm/v/@one-touch/react-native.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/react-native"><img src="https://img.shields.io/npm/dy/@one-touch/react-native.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/react-native">API 参考</a>
</p>

此触摸绑定在 JavaScript 线程执行。使用 `one-touch/react-native-reanimated` 的 `createReanimatedAdapter` 可在 UI 线程处理平移、捏合和旋转。 [React Native Reanimated](https://one-touch.ntnyq.dev/zh/packages/react-native-reanimated)

## 安装

```sh
pnpm add @one-touch/react-native @one-touch/recognizers
```

## 用法

在组件中调用下方 Hook，将 `handlers` 展开到 `<View {...handlers} />`。处理器读取 `nativeEvent.timestamp`、`touches` 和 `changedTouches`，使用相对根视图的 `pageX`、`pageY`，通过 `rawEvent` 保留原事件。需要局部坐标时传入 `mapPoint`。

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

将原始事件传给 `onTouchCancel`，用 `nativeEvent.changedTouches` 标明被取消的触点，保留 `touches` 中仍按下的触点。默认取消整个会话。设置 `pointerCancel: 'contact'` 可保留其余触点。若还需恢复拖动，设置 `pan: { resumeAfterMultiTouch: true }`，剩余手指从当前位置重新计算拖动阈值。

保持插件引用稳定。回调更新保留当前会话，配置变化会重建会话。页面隐藏时调用 `gesture.cancel()`，卸载时 Hook 自动清理。处理器转发四个触摸阶段，响应权和滚动策略由宿主控制。

已有会话可使用 `createNativeTouchHandlers(gesture)`，由调用方负责销毁。每个视图只绑定一组处理器。

## 插件注册顺序

默认预设通过顶层字段配置内置手势。`options` 只配置追加的插件，例如 `{ plugins: [edge], pan: { threshold: 8 }, options: { edge: { width: 32 } } }`。

通过 `only: ['pan', 'tap']` 选择内置识别器。省略 `only` 时安装全部九个，传入 `[]` 时仅安装追加的插件。选择 `tap` 即可监听单击和双击。名称顺序不影响派发顺序。 替换为相同名称集合会保留活动会话和定时器。增删名称会重建管理器。使用内联数组或 `as const` 保留事件和配置的类型推导。

`useNativeGesture` 将 `plugins` 排在选中的内置插件之后校验。按名称引用内置插件，例如 `requires: ['tap']`。必需依赖和已安装的可选依赖都须先于使用方注册。直接传入数组字面量，或用 `as const` 保留元组。TypeScript 会检查整个元组中的事件名与回调名冲突，包括预设内置插件。管理器在执行 `setup` 前校验动态数组和插件对象引用。

通过 `binding.gesture` 访问手势实例。`subscribe(name, listener)` 和 `once(name, listener)` 根据已注册的插件推导事件名和载荷，均返回取消订阅函数。`extensions` 按插件名推导扩展，例如预设中的 `binding.gesture.extensions.tap?.hasPendingTap()`。

在 `binding.gesture` 上调用 `getPlugins()`、`getDependencyGraph()` 和 `getPluginOptions(name)` 查询当前管理器。挂载前和卸载后返回 `undefined`，重建失败后仍可查询原管理器。

挂载前可以订阅。配置变更重建管理器时保留订阅，`once` 在首次调用前移除监听器。卸载时清除订阅。挂载前、插件缺席或卸载后，对应扩展为 `undefined`。重建成功后请重新读取扩展。若新插件安装失败，绑定会抛出原始异常。组件仍挂载时，原实例的触点、回调、订阅和定时器保持有效。

调用 `gesture.disable(name)` 或 `gesture.enable(name)` 控制单个插件。`gesture.disable()` 会取消当前会话并清理待执行任务。`gesture.enable()` 从下一次按下开始接收输入。管理器重建后保留各插件的启用状态。挂载后调用 `gesture.updateOptions(patch)` 按插件名更新配置，例如预设支持 `gesture.updateOptions({ pan: { threshold: 8 } })`。配置变化会取消当前手势并重新安装插件，保留订阅。补丁仅作用于当前管理器，未挂载时忽略。需要跨重建保留的配置请写入框架选项。

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
