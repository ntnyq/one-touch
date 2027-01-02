---
outline: 2
pageClass: api-detail
---

# 共享绑定 {#overview}

## createBinding() {#create-binding}

为一个交互区域创建预设绑定控制器。

- **导入** `@one-touch/bindings`

- **类型**

  ```ts
  function createBinding<
    TRaw = unknown,
    TPlugins extends readonly PluginRegistration[] = readonly [],
    TOnly extends PresetSelection = PresetSelection,
  >(): BindingController<
    TRaw,
    | Record<string, never>
    | UseGestureOptions<TRaw, readonly [], TOnly>
    | UseGestureOptions<TRaw, TPlugins, TOnly>,
    TPlugins,
    true,
    TOnly
  >
  ```

- **详细信息**

  插件延迟到组件提交时安装，支持严格模式下重新挂载。若重建期间注册校验、配置解析、插件安装或新管理器的浏览器绑定失败，`update(options)` 会抛出原始异常。原管理器和待触发的定时器仍有效，可再次调用 `update` 重试。

  通过 `only: ['pan', 'tap']` 选择内置识别器。省略 `only` 时安装全部九个，传入 `[]` 时仅安装追加的插件。选择 `tap` 即可监听单击和双击。名称顺序不影响派发顺序。只要识别器集合相同，活动会话和定时器就会保留，包括在省略 `only` 与显式列出全部九个名称之间切换。增删名称会重建管理器。使用内联数组或 `as const` 保留事件和配置的类型推导。

- **示例**

  ```ts
  import { createBinding } from '@one-touch/bindings'
  const controller = createBinding()
  controller.update({ onTap: frame => console.log(frame.center) })
  controller.binding.ref(document.body)
  controller.dispose()
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [UseGestureOptions](./bindings.md#use-gesture-options) · [包文档](../packages/bindings.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/bindings/src/core.ts)

## createPluginBinding() {#create-plugin-binding}

为明确指定的识别器创建绑定控制器。

- **导入** `@one-touch/bindings`

- **类型**

  ```ts
  function createPluginBinding<
    const TPlugins extends readonly PluginRegistration[],
    TRaw = unknown,
  >(): BindingController<
    TRaw,
    PluginGestureOptions<TPlugins, TRaw>,
    TPlugins,
    false
  >
  ```

- **详细信息**

  释放控制器后可以重新安装，适用于自行管理生命周期的框架适配器。`update(options)` 在新插件全部安装成功后才替换原实例。失败时原扩展与订阅保持有效，重试成功后恢复有效订阅和待触发的 `once` 监听器。

- **示例**

  ```ts
  import { createPluginBinding } from '@one-touch/bindings'
  import { createTap } from '@one-touch/recognizers'
  const tap = createTap()
  const controller = createPluginBinding<readonly [typeof tap]>()
  controller.update({
    plugins: [tap],
    onTap: event => console.log(event.center),
  })
  controller.dispose()
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [PluginGestureOptions](./bindings.md#plugin-gesture-options) · [包文档](../packages/bindings.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/bindings/src/controller.ts)

## UseGestureOptions {#use-gesture-options}

配置框架适配器的预设手势。

- **导入** `@one-touch/bindings`、`one-touch/react`、`one-touch/solid`、`one-touch/svelte`、`one-touch/angular`、`@one-touch/react`、`@one-touch/solid`、`@one-touch/svelte`、`@one-touch/angular`

- **类型**

  ```ts
  type UseGestureOptions<
    TRaw = unknown,
    TPlugins extends readonly PluginRegistration[] = readonly [],
    TOnly extends PresetSelection = PresetSelection,
  > = GestureOptions<TRaw, TPlugins, TOnly> & BindGestureOptions
  ```

- **详细信息**

  可同时设置附加插件、事件回调与浏览器滚动策略。类型检查包含预设识别器声明的事件和回调名。

- **详细信息**

  默认预设通过顶层字段配置内置手势。`options` 只配置追加的插件，例如 `{ plugins: [edge], pan: { threshold: 8 }, options: { edge: { width: 32 } } }`。

- **示例**

  ```ts
  import type { UseGestureOptions } from '@one-touch/bindings'

  const options: UseGestureOptions = {
    onTap: frame => console.log(frame.center),
  }
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [BindGestureOptions](./dom-types.md#bind-gesture-options) · [包文档](../packages/bindings.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/bindings/src/types.ts)

## PluginGestureOptions {#plugin-gesture-options}

配置只使用显式插件的框架绑定。

- **导入** `@one-touch/bindings`、`one-touch/react`、`one-touch/solid`、`one-touch/svelte`、`one-touch/angular`、`@one-touch/react`、`@one-touch/solid`、`@one-touch/svelte`、`@one-touch/angular`

- **类型**

  ```ts
  type PluginGestureOptions<
    TPlugins extends readonly PluginRegistration[],
    TRaw = unknown,
  > = ManagerOptions<TPlugins, TRaw> & BindGestureOptions
  ```

- **详细信息**

  插件元组决定可用的选项与事件类型。仅检查显式注册项的事件和回调名冲突。

- **详细信息**

  显式注册 `createTap()` 时，通过 `options.tap.doubleTap` 设置双击条件。内置预设保留顶层 `doubleTap`。两种入口均可调用 `updateOptions({ tap: { doubleTap: { distance: 16 } } })` 更新距离并保留原有间隔。

  显式插件绑定从 `options[name]` 读取插件配置。浏览器策略保留在顶层。例如，`buttons: 1` 筛选指针输入，`options.buttons` 配置名为 `buttons` 的插件。传入等价配置或更换回调时保留当前手势。

- **示例**

  ```ts
  import type { PluginGestureOptions } from '@one-touch/bindings'

  const options: PluginGestureOptions<readonly []> = { plugins: [] }
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [ManagerOptions](./manager.md#manager-options) · [BindGestureOptions](./dom-types.md#bind-gesture-options) · [包文档](../packages/bindings.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/bindings/src/types.ts)

## GestureBinding {#gesture-binding}

描述组件实例持有的稳定绑定。

- **导入** `@one-touch/bindings`、`one-touch/react`、`one-touch/solid`、`one-touch/angular`、`@one-touch/react`、`@one-touch/solid`、`@one-touch/angular`

- **类型**

  ```ts
  interface GestureBinding<
    TRaw = unknown,
    TPlugins extends readonly PluginRegistration[] = readonly [],
    TPreset extends boolean = true,
    TOnly extends PresetSelection = PresetSelection,
  > {
    readonly gesture: Omit<GestureInstance<TRaw>, 'enable' | 'disable'>
      & Pick<
        GestureManager<BindingPlugins<TPlugins, TPreset, TOnly>, TRaw>,
        'subscribe' | 'once' | 'enable' | 'disable' | 'updateOptions'
      >
      & PluginInspection<
        BindingPlugins<TPlugins, TPreset, TOnly>[number],
        undefined
      > & {
        readonly extensions: Partial<
          GestureManager<
            BindingPlugins<TPlugins, TPreset, TOnly>,
            TRaw
          >['extensions']
        >
      }
    readonly handlers: ReturnType<typeof createTouchHandlers<TRaw>>
    readonly ref: (element: GestureTarget | null) => void
  }
  ```

- **详细信息**

  通过 `gesture` 控制会话，通过 `handlers` 转发事件，通过 `ref` 绑定元素。

  `gesture.getPlugins()`、`gesture.getDependencyGraph()` 和 `gesture.getPluginOptions(name)` 实现 [PluginInspection](./registrations.md#plugin-inspection)。每次查询都读取当前管理器，挂载前和卸载后返回 `undefined`。

- **成员**

  - `gesture` 会话控制器。
  - `handlers` 触摸事件处理函数。
  - `ref` 元素绑定回调。

- **示例**

  ```ts
  import type { GestureBinding } from '@one-touch/bindings'

  function cancel(binding: GestureBinding) {
    binding.gesture.cancel()
  }
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [GestureManager](./manager.md#gesture-manager) · [GestureTarget](./dom-types.md#gesture-target) · [包文档](../packages/bindings.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/bindings/src/types.ts)
