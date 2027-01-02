---
outline: 2
pageClass: api-detail
---

# Svelte {#overview}

## gesture() {#gesture}

在 Svelte 元素上绑定预设和附加插件。

- **导入** `one-touch/svelte`、`@one-touch/svelte`

- **类型**

  ```ts
  function gesture<
    TRaw = unknown,
    const TPlugins extends readonly PluginRegistration[] = readonly [],
    const TOnly extends NonNullable<UseGestureOptions['only']> = NonNullable<
      UseGestureOptions['only']
    >,
  >(
    node: GestureTarget,
    options?: UseGestureOptions<TRaw, TPlugins, TOnly>,
  ): {
    gesture: GestureBinding<TRaw, TPlugins, true, TOnly>['gesture']
    update(value?: UseGestureOptions<TRaw, TPlugins, TOnly>): void
    destroy: () => void
  }
  ```

- **参数**

  - `node` 动作接收的元素。
  - `options` 当前识别器配置和回调。

- **返回值**

  返回会话控制接口和用于更新与卸载的动作钩子。若 `action.update` 重建管理器失败，原绑定继续接收输入，已有订阅和计时任务保持有效。

  通过 `only: ['pan', 'tap']` 选择内置识别器。省略 `only` 时安装全部九个，传入 `[]` 时仅安装追加的插件。选择 `tap` 即可监听单击和双击。名称顺序不影响派发顺序。 替换为相同名称集合会保留活动会话和定时器。增删名称会重建管理器。使用内联数组或 `as const` 保留事件和配置的类型推导。

- **示例**

  ```ts
  import { gesture } from 'one-touch/svelte'
  const binding = gesture(document.body, { onTap: console.log })
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [GestureTarget](./dom-types.md#gesture-target) · [UseGestureOptions](./bindings.md#use-gesture-options) · [包文档](../packages/svelte.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/svelte/src/core.ts)

## pluginGesture() {#plugin-gesture}

在 Svelte 元素上只绑定指定插件。

- **导入** `one-touch/svelte`、`@one-touch/svelte`

- **类型**

  ```ts
  function pluginGesture<
    const TPlugins extends readonly PluginRegistration[],
    TRaw = unknown,
  >(
    node: GestureTarget,
    options: PluginGestureOptions<TPlugins, TRaw>,
  ): {
    gesture: GestureBinding<TRaw, TPlugins, false>['gesture']
    update: (value: PluginGestureOptions<TPlugins, TRaw>) => void
    destroy: () => void
  }
  ```

- **参数**

  - `node` 动作接收的元素。
  - `options` 当前插件配置和回调。

- **详细信息**

  使用动作更新钩子同步配置，在卸载时释放绑定。若 `action.update` 重建管理器失败，原绑定继续接收输入，已有订阅和计时任务保持有效。

- **示例**

  ```ts
  import { createTap } from 'one-touch/recognizers'
  import { pluginGesture } from 'one-touch/svelte'
  const binding = pluginGesture(document.body, {
    plugins: [createTap()],
    onTap: console.log,
  })
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [GestureTarget](./dom-types.md#gesture-target) · [PluginGestureOptions](./bindings.md#plugin-gesture-options) · [包文档](../packages/svelte.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/svelte/src/core.ts)
