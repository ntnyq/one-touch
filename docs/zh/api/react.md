---
outline: 2
pageClass: api-detail
---

# React {#overview}

## usePluginGesture() {#use-plugin-gesture}

在 React 组件内安装指定的识别器。

- **导入** `one-touch/react`、`@one-touch/react`

- **类型**

  ```ts
  function usePluginGesture<
    const TPlugins extends readonly PluginRegistration[],
    TRaw = unknown,
  >(
    options: PluginGestureOptions<TPlugins, TRaw>,
  ): GestureBinding<TRaw, TPlugins, false>
  ```

- **参数**

  - `options` 稳定的插件元组、配置和事件回调。

- **返回值**

  返回组件事件处理函数、会话控制接口和元素引用，插件列表应保持稳定。

- **示例**

  ```ts
  import { usePluginGesture } from 'one-touch/react'
  import { createTap } from 'one-touch/recognizers'
  const plugins = [createTap()] as const
  function useTap() {
    return usePluginGesture({
      plugins,
      onTap: event => console.log(event.center),
    })
  }
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [PluginGestureOptions](./bindings.md#plugin-gesture-options) · [包文档](../packages/react.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/react/src/controller.ts)

## useGesture() {#use-gesture}

为 React 组件创建预设手势会话。

- **导入** `one-touch/react`、`@one-touch/react`

- **类型**

  ```ts
  function useGesture<
    TRaw = unknown,
    const TPlugins extends readonly PluginRegistration[] = readonly [],
    const TOnly extends NonNullable<UseGestureOptions['only']> = NonNullable<
      UseGestureOptions['only']
    >,
  >(
    options: UseGestureOptions<TRaw, TPlugins, TOnly>,
  ): GestureBinding<TRaw, TPlugins, true, TOnly>
  function useGesture<TRaw = unknown>(): GestureBinding<TRaw>
  ```

- **参数**

  - `options` 阈值、回调、插件与可选的浏览器触摸策略。

- **详细信息**

  使用返回的 `ref` 绑定元素，组件卸载时释放会话。

  通过 `only: ['pan', 'tap']` 选择内置识别器。省略 `only` 时安装全部九个，传入 `[]` 时仅安装追加的插件。选择 `tap` 即可监听单击和双击。名称顺序不影响派发顺序。 替换为相同名称集合会保留活动会话和定时器。增删名称会重建管理器。使用内联数组或 `as const` 保留事件和配置的类型推导。

- **示例**

  ```ts
  import { useGesture } from 'one-touch/react'
  function useDrag() {
    return useGesture({ onPan: event => console.log(event.movement) })
  }
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [UseGestureOptions](./bindings.md#use-gesture-options) · [包文档](../packages/react.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/react/src/core.ts)
