<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/solid</h1>

<p align="center">SolidJS 手势绑定</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/solid"><img src="https://img.shields.io/npm/v/@one-touch/solid.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/solid"><img src="https://img.shields.io/npm/dy/@one-touch/solid.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/solid">API 参考</a>
</p>

## 安装

```sh
pnpm add one-touch solid-js
```

安装 `solid-js ^1.9.0`，从 `one-touch/solid` 或 `@one-touch/solid` 导入。

## 导出

- **函数** `createGesture`、`createPluginGesture`
- **类型** `UseGestureOptions`、`PluginGestureOptions`、`GestureBinding`

## 用法

在组件初始化时调用 `createGesture`，将返回的 `ref` 传给 JSX 元素，例如 `<div ref={binding.ref} />`。传入读取信号的函数可更新回调。Solid 在客户端执行副作用，组件卸载时自动解绑。手动转发事件时使用 `handlers`，同一元素只接入一种输入源。

```ts
import { createGesture } from 'one-touch/solid'

export function createSurface(readTap: () => () => void) {
  const binding = createGesture(() => ({
    onTap: readTap(),
    touchAction: 'none',
  }))
  return binding
}
```

只修改回调时保留当前触点和计时器。修改识别阈值会重新创建会话。使用 `createPluginGesture` 时通过 `plugins` 显式指定识别器，回调和规则由插件元组推断。

## 插件注册顺序

显式插件绑定从 `options[name]` 读取插件配置。浏览器策略保留在顶层。例如，`buttons: 1` 筛选指针输入，`options.buttons` 配置名为 `buttons` 的插件。传入等价配置或更换回调时保留当前手势。

默认预设通过顶层字段配置内置手势。`options` 只配置追加的插件，例如 `{ plugins: [edge], pan: { threshold: 8 }, options: { edge: { width: 32 } } }`。

通过 `only: ['pan', 'tap']` 选择内置识别器。省略 `only` 时安装全部九个，传入 `[]` 时仅安装追加的插件。选择 `tap` 即可监听单击和双击。名称顺序不影响派发顺序。 替换为相同名称集合会保留活动会话和定时器。增删名称会重建管理器。使用内联数组或 `as const` 保留事件和配置的类型推导。

`createGesture` 将 `plugins` 排在选中的内置插件之后校验。按名称引用内置插件，例如 `requires: ['tap']`。`createPluginGesture` 仅校验显式传入的插件元组。必需依赖和已安装的可选依赖都须先于使用方注册。直接传入数组字面量，或用 `as const` 保留元组。TypeScript 会检查整个元组中的事件名与回调名冲突，包括预设内置插件。管理器在执行 `setup` 前校验动态数组和插件对象引用。

通过 `binding.gesture` 访问手势实例。`subscribe(name, listener)` 和 `once(name, listener)` 根据已注册的插件推导事件名和载荷，均返回取消订阅函数。`extensions` 按插件名推导扩展，例如预设中的 `binding.gesture.extensions.tap?.hasPendingTap()`。需要显式标注时，预设使用 `GestureBinding<TRaw, typeof plugins>`，仅注册指定插件时使用 `GestureBinding<TRaw, typeof plugins, false>`。

在 `binding.gesture` 上调用 `getPlugins()`、`getDependencyGraph()` 和 `getPluginOptions(name)` 查询当前管理器。挂载前和卸载后返回 `undefined`，重建失败后仍可查询原管理器。

挂载前可以订阅。配置变更重建管理器时保留订阅，`once` 在首次调用前移除监听器。卸载时清除订阅。挂载前、插件缺席或卸载后，对应扩展为 `undefined`。重建成功后请重新读取扩展。若新插件安装失败，绑定会抛出原始异常。组件仍挂载时，原实例的触点、回调、订阅和定时器保持有效。

调用 `gesture.disable(name)` 或 `gesture.enable(name)` 控制单个插件。`gesture.disable()` 会取消当前会话并清理待执行任务。`gesture.enable()` 从下一次按下开始接收输入。管理器重建后保留各插件的启用状态。挂载后调用 `gesture.updateOptions(patch)` 按插件名更新配置，例如预设支持 `gesture.updateOptions({ pan: { threshold: 8 } })`。配置变化会取消当前手势并重新安装插件，保留订阅。补丁仅作用于当前管理器，未挂载时忽略。需要跨重建保留的配置请写入框架选项。

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
