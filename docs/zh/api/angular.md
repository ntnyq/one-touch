---
outline: 2
pageClass: api-detail
---

# Angular {#overview}

## OneTouchDirective {#one-touch-directive}

在 Angular 模板元素上绑定预设手势。

- **导入** `one-touch/angular`、`@one-touch/angular`

- **类型**

  ```ts
  class OneTouchDirective {
    set oneTouch(value: UseGestureOptions | '' | null | undefined)
    readonly oneTouchTap: EventEmitter<Payload<'onTap'>>
    readonly oneTouchDoubleTap: EventEmitter<Payload<'onDoubleTap'>>
    readonly oneTouchLongPress: EventEmitter<Payload<'onLongPress'>>
    readonly oneTouchPan: EventEmitter<Payload<'onPan'>>
    readonly oneTouchSwipe: EventEmitter<Payload<'onSwipe'>>
    readonly oneTouchPinch: EventEmitter<Payload<'onPinch'>>
    readonly oneTouchRotate: EventEmitter<Payload<'onRotate'>>
    readonly binding: import('@one-touch/bindings').GestureBinding<
      unknown,
      readonly [],
      true
    >
  }
  ```

- **详细信息**

  通过模板引用导出 `oneTouch` 即可读取控制接口，通过输出事件接收识别结果。

- **成员**

  - `oneTouch` 手势指令输入。
  - `oneTouchTap` 点击事件。
  - `oneTouchDoubleTap` 双击事件。
  - `oneTouchLongPress` 长按事件。
  - `oneTouchPan` 拖动事件。
  - `oneTouchSwipe` 滑动事件。
  - `oneTouchPinch` 缩放事件。
  - `oneTouchRotate` 旋转事件。
  - `binding` 模板可访问的手势绑定。

- **示例**

  ```ts
  import { OneTouchDirective } from 'one-touch/angular'

  const metadata = {
    imports: [OneTouchDirective],
    template:
      '<button oneTouch (oneTouchTap)="count = count + 1">{{ count }}</button>',
  }
  ```

- **相关链接**

  [UseGestureOptions](./bindings.md#use-gesture-options) · [包文档](../packages/angular.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/angular/src/directive.ts)

## injectGesture() {#inject-gesture}

在 Angular 注入上下文中为宿主安装预设和附加插件。

- **导入** `one-touch/angular`、`@one-touch/angular`

- **类型**

  ```ts
  function injectGesture<
    TRaw = unknown,
    const TPlugins extends readonly PluginRegistration[] = readonly [],
  >(
    options?:
      | UseGestureOptions<TRaw, TPlugins>
      | (() => UseGestureOptions<TRaw, TPlugins>),
  ): GestureBinding<TRaw, TPlugins, true>
  ```

- **参数**

  - `options` 手势配置和回调，或读取最新配置的函数。

- **详细信息**

  宿主销毁时自动释放绑定。

- **示例**

  ```ts
  import { injectGesture } from 'one-touch/angular'

  export function injectTapSurface() {
    return injectGesture({ onTap: console.log })
  }
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [UseGestureOptions](./bindings.md#use-gesture-options) · [包文档](../packages/angular.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/angular/src/core.ts)

## injectPluginGesture() {#inject-plugin-gesture}

在 Angular 宿主上仅安装指定插件。

- **导入** `one-touch/angular`、`@one-touch/angular`

- **类型**

  ```ts
  function injectPluginGesture<
    const TPlugins extends readonly PluginRegistration[],
    TRaw = unknown,
  >(
    options:
      | PluginGestureOptions<TPlugins, TRaw>
      | (() => PluginGestureOptions<TPlugins, TRaw>),
  ): GestureBinding<TRaw, TPlugins, false>
  ```

- **参数**

  - `options` 插件列表与回调，或读取当前配置的函数。

- **详细信息**

  按插件列表推导可用事件，宿主销毁时释放资源。

- **示例**

  ```ts
  import { injectPluginGesture } from 'one-touch/angular'
  import { createTap } from 'one-touch/recognizers'

  export function injectTapSurface() {
    return injectPluginGesture({ plugins: [createTap()], onTap: console.log })
  }
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [PluginGestureOptions](./bindings.md#plugin-gesture-options) · [包文档](../packages/angular.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/angular/src/core.ts)
