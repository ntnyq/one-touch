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
    const TOnly extends NonNullable<UseGestureOptions['only']> = NonNullable<
      UseGestureOptions['only']
    >,
  >(
    options?:
      | UseGestureOptions<TRaw, TPlugins, TOnly>
      | (() => UseGestureOptions<TRaw, TPlugins, TOnly>),
  ): GestureBinding<TRaw, TPlugins, true, TOnly>
  ```

- **参数**

  - `options` 当前识别器配置和回调，或读取配置的函数。

- **返回值**

  返回稳定的控制接口和 JSX 元素引用。

  通过 `only: ['pan', 'tap']` 选择内置识别器。省略 `only` 时安装全部九个，传入 `[]` 时仅安装追加的插件。选择 `tap` 即可监听单击和双击。名称顺序不影响派发顺序。 替换为相同名称集合会保留活动会话和定时器。增删名称会重建管理器。使用内联数组或 `as const` 保留事件和配置的类型推导。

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
