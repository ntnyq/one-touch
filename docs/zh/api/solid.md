---
outline: 2
pageClass: api-detail
---

# Solid {#overview}

## createGesture() {#create-gesture}

将预设和附加插件绑定到 Solid 响应式作用域。

- **导入** `one-touch/solid`、`@one-touch/solid`

- **类型**

  ```ts
  function createGesture<
    TRaw = unknown,
    const TPlugins extends readonly PluginRegistration[] = readonly [],
  >(
    options?:
      | UseGestureOptions<TRaw, TPlugins>
      | (() => UseGestureOptions<TRaw, TPlugins>),
  ): GestureBinding<TRaw, TPlugins, true>
  ```

- **参数**

  - `options` 当前识别器配置和回调，或读取配置的函数。

- **返回值**

  返回稳定的控制接口和 JSX 元素引用。

- **示例**

  ```ts
  import { createGesture } from 'one-touch/solid'
  const binding = createGesture({ onTap: console.log })
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [UseGestureOptions](./bindings.md#use-gesture-options) · [包文档](../packages/solid.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/solid/src/core.ts)

## createPluginGesture() {#create-plugin-gesture}

在 Solid 作用域内仅绑定显式注册的插件。

- **导入** `one-touch/solid`、`@one-touch/solid`

- **类型**

  ```ts
  function createPluginGesture<
    const TPlugins extends readonly PluginRegistration[],
    TRaw = unknown,
  >(
    options:
      | PluginGestureOptions<TPlugins, TRaw>
      | (() => PluginGestureOptions<TPlugins, TRaw>),
  ): GestureBinding<TRaw, TPlugins, false>
  ```

- **参数**

  - `options` 插件配置和回调，或读取配置的函数。

- **详细信息**

  使用返回的 JSX 引用连接目标元素。

- **示例**

  ```ts
  import { createTap } from 'one-touch/recognizers'
  import { createPluginGesture } from 'one-touch/solid'
  const binding = createPluginGesture({
    plugins: [createTap()],
    onTap: console.log,
  })
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [PluginGestureOptions](./bindings.md#plugin-gesture-options) · [包文档](../packages/solid.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/solid/src/core.ts)
