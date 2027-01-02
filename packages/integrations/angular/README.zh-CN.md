<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/angular</h1>

<p align="center">Angular 手势绑定</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/angular"><img src="https://img.shields.io/npm/v/@one-touch/angular.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/angular"><img src="https://img.shields.io/npm/dy/@one-touch/angular.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/angular">API 参考</a>
</p>

## 安装

```sh
pnpm add one-touch
```

安装 `@angular/core 20–22`，从 `one-touch/angular` 或 `@one-touch/angular` 导入。

## 导出

- **函数** `injectGesture`、`injectPluginGesture`
- **类型** `UseGestureOptions`、`PluginGestureOptions`、`GestureBinding`
- **指令** `OneTouchDirective`

## 用法

### 模板指令

将独立指令 `OneTouchDirective` 加入组件的 `imports`。在目标元素上写 `oneTouch` 使用默认配置，或用 `[oneTouch]="options"` 传入 `UseGestureOptions`。传入 `null` 或 `undefined` 会恢复默认配置。

```ts
import { Component, signal } from '@angular/core'
import { OneTouchDirective, type UseGestureOptions } from 'one-touch/angular'

@Component({
  selector: 'tap-surface',
  imports: [OneTouchDirective],
  template: `
    <button
      [oneTouch]="options"
      (oneTouchTap)="increment()"
    >
      {{ count() }}
    </button>
  `,
})
export class TapSurface {
  readonly options: UseGestureOptions = { touchAction: 'manipulation' }
  readonly count = signal(0)

  increment() {
    this.count.update(n => n + 1)
  }
}
```

模板事件包括 `oneTouchTap`、`oneTouchDoubleTap`、`oneTouchLongPress`、`oneTouchPan`、`oneTouchSwipe`、`oneTouchPinch` 和 `oneTouchRotate`。指令先调用配置中的对应回调，再将同一事件作为 `$event` 发给模板。其他手势可通过配置回调处理。

用 `#surface="oneTouch"` 获取指令实例，调用 `surface.binding.gesture.cancel()` 可取消当前手势。更新配置时传入新对象。元素移除时自动解绑。

### 依赖注入

在组件或指令的字段初始化器或构造函数中调用 `injectGesture`。Angular 在浏览器渲染后自动绑定宿主元素，服务端渲染期间跳过绑定。宿主销毁时自动移除监听器并销毁会话。

```ts
import { Component, signal } from '@angular/core'
import { injectGesture } from 'one-touch/angular'

@Component({ selector: 'tap-counter', template: '{{ count() }}' })
export class TapCounter {
  readonly count = signal(0)
  readonly step = signal(1)
  readonly binding = injectGesture(() => {
    const step = this.step()
    return { onTap: () => this.count.update(n => n + step) }
  })
}
```

传入静态配置对象或读取 Signal 的函数。仅更新回调会保留当前触点和计时器，修改识别阈值会重建会话。返回的 `GestureBinding` 提供 `binding.gesture.cancel()` 等控制方法。使用 `injectPluginGesture({ plugins: [createTap()], onTap: console.log })` 可只注册指定插件。请从 `one-touch/recognizers` 导入 `createTap`。

## 插件注册顺序

显式插件绑定从 `options[name]` 读取插件配置。浏览器策略保留在顶层。例如，`buttons: 1` 筛选指针输入，`options.buttons` 配置名为 `buttons` 的插件。传入等价配置或更换回调时保留当前手势。

默认预设通过顶层字段配置内置手势。`options` 只配置追加的插件，例如 `{ plugins: [edge], pan: { threshold: 8 }, options: { edge: { width: 32 } } }`。

通过 `only: ['pan', 'tap']` 选择内置识别器。省略 `only` 时安装全部九个，传入 `[]` 时仅安装追加的插件。选择 `tap` 即可监听单击和双击。名称顺序不影响派发顺序。 替换为相同名称集合会保留活动会话和定时器。增删名称会重建管理器。使用内联数组或 `as const` 保留事件和配置的类型推导。

`injectGesture` 将 `plugins` 排在选中的内置插件之后校验。按名称引用内置插件，例如 `requires: ['tap']`。`injectPluginGesture` 仅校验显式传入的插件元组。必需依赖和已安装的可选依赖都须先于使用方注册。直接传入数组字面量，或用 `as const` 保留元组。TypeScript 会检查整个元组中的事件名与回调名冲突，包括预设内置插件。管理器在执行 `setup` 前校验动态数组和插件对象引用。

通过 `binding.gesture` 访问手势实例。`subscribe(name, listener)` 和 `once(name, listener)` 根据已注册的插件推导事件名和载荷，均返回取消订阅函数。`extensions` 按插件名推导扩展，例如预设中的 `binding.gesture.extensions.tap?.hasPendingTap()`。需要显式标注时，预设使用 `GestureBinding<TRaw, typeof plugins>`，仅注册指定插件时使用 `GestureBinding<TRaw, typeof plugins, false>`。

在 `binding.gesture` 上调用 `getPlugins()`、`getDependencyGraph()` 和 `getPluginOptions(name)` 查询当前管理器。挂载前和卸载后返回 `undefined`，重建失败后仍可查询原管理器。

挂载前可以订阅。配置变更重建管理器时保留订阅，`once` 在首次调用前移除监听器。卸载时清除订阅。挂载前、插件缺席或卸载后，对应扩展为 `undefined`。重建成功后请重新读取扩展。若新插件安装失败，绑定会抛出原始异常。组件仍挂载时，原实例的触点、回调、订阅和定时器保持有效。

调用 `gesture.disable(name)` 或 `gesture.enable(name)` 控制单个插件。`gesture.disable()` 会取消当前会话并清理待执行任务。`gesture.enable()` 从下一次按下开始接收输入。管理器重建后保留各插件的启用状态。挂载后调用 `gesture.updateOptions(patch)` 按插件名更新配置，例如预设支持 `gesture.updateOptions({ pan: { threshold: 8 } })`。配置变化会取消当前手势并重新安装插件，保留订阅。补丁仅作用于当前管理器，未挂载时忽略。需要跨重建保留的配置请写入框架选项。

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
