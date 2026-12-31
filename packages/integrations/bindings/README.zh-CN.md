# @one-touch/bindings

[English](README.md) · 简体中文

框架适配器共用此包。使用 [Vue](https://one-touch.ntnyq.dev/zh/packages/vue) 或 [React](https://one-touch.ntnyq.dev/zh/packages/react) 时由对应入口管理生命周期。开发其他框架适配器时，可直接安装 `@one-touch/bindings`。

## 导出

- **函数** `createBinding`、`createPluginBinding`
- **类型** `GestureBinding`、`UseGestureOptions`、`PluginGestureOptions`

控制器提供 `binding: GestureBinding`、`update(options)` 和 `dispose()`。`update` 接收 `UseGestureOptions`。

## 示例

```ts
import { createBinding } from '@one-touch/bindings'

export function mount(element: HTMLElement) {
  const controller = createBinding()
  controller.update({ onTap: event => console.log(event.center) })
  controller.binding.ref(element)
  return controller.dispose
}
```

- 第一次调用 `update(options)` 时安装识别器，后续调用同步配置。仅替换回调会保留触点和定时器。
- `binding.ref(element)` 绑定浏览器元素，传入 `null` 解除绑定。小程序使用 `binding.handlers` 转发组件事件。
- `dispose()` 释放当前实例，后续 `update` 可以重新挂载。调用 `binding.gesture.destroy()` 永久停止绑定。卸载后到达的事件会被忽略。

绑定层转发 `clock` 和 `trace`。替换调试回调保留会话，更换时钟实例或开关调试会重建管理器。 详见[录制、回放与调试](https://one-touch.ntnyq.dev/zh/packages/devtools)。

## 更换映射函数

`createBinding().update({ mapPoint })` 按函数引用比较映射配置。只更新回调时复用同一函数。替换映射函数会清理活动触点和待执行的定时器，公开处理器保持稳定。

## 接入与升级

自定义适配器需直接安装 `@one-touch/bindings`。组件重新渲染时复用控制器，卸载时调用 `dispose()`。

[发布检查与兼容性](https://one-touch.ntnyq.dev/zh/develop/release)

## 配置稳定性

更换回调、调整选项字段顺序或用新数组按原顺序传入相同插件实例时，保留触点和计时器。替换 `mapPoint`、插件实例或阈值时，绑定会静默重建管理器。插件和规则的顺序参与比较。切换浏览器目标会静默重置旧绑定。需要回滚界面时，在解绑前调用 `gesture.cancel()`。

## 按需注册识别器

自定义适配器可使用 `createPluginBinding<typeof plugins>()`，配置类型为 `PluginGestureOptions<typeof plugins>`。每次更新都需传入元组。

```ts
import { createPluginBinding } from '@one-touch/bindings'
import { createTap } from '@one-touch/recognizers'

const plugins = [createTap()] as const
const controller = createPluginBinding<typeof plugins>()
controller.update({ plugins, onTap: event => console.log(event.center) })
controller.binding.ref(document.body)
controller.dispose()
```

只更新回调时复用插件实例可保留活动触点。替换插件或改变顺序会重建管理器并清理定时器。重复名称会在安装时抛错。每次挂载独立维护状态。需要访问有类型推导的 `extensions` 时，直接使用 `createManager` 管理实例。
