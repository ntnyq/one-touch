---
outline: 2
pageClass: api-detail
---

# Vue {#overview}

## useGesture() {#use-gesture}

在 Vue 组件或作用域内创建手势绑定，随作用域销毁自动清理。

- **导入** `one-touch/vue`、`@one-touch/vue`

- **类型**

  ```ts
  function useGesture<TRaw = unknown>(): GestureBinding<TRaw>

  function useGesture<
    TRaw = unknown,
    const TPlugins extends readonly PluginRegistration[] = readonly [],
    const TOnly extends NonNullable<UseGestureOptions['only']> = NonNullable<
      UseGestureOptions['only']
    >,
  >(
    options: MaybeRefOrGetter<UseGestureOptions<TRaw, TPlugins, TOnly>>,
  ): GestureBinding<TRaw, TPlugins, true, TOnly>
  ```

- **参数**

  `options` 支持配置对象、ref 或 getter。通过 `options.target` 传入元素、模板引用或 getter。仅指定目标时，使用 `useGesture({ target: surface })`。无参调用使用默认识别器。

- **返回值**

  返回 `GestureBinding`。用 `ref` 绑定模板元素，用 `gesture` 控制会话，用 `handlers` 转发组件事件。

- **详细信息**

  在 `setup` 中为每个交互区域调用一次。省略 `target` 时，将返回的回调绑定到元素的 `:ref`。元素替换时解除旧绑定，传入 `null` 时停止监听。

  通过 `only: ['pan', 'tap']` 选择内置识别器。省略 `only` 时安装全部九个，传入 `[]` 时仅安装追加的插件。选择 `tap` 即可监听单击和双击。名称顺序不影响派发顺序。 替换为相同名称集合会保留活动会话和定时器。增删名称会重建管理器。使用内联数组或 `as const` 保留事件和配置的类型推导。

- **示例**

  ```vue
  <script setup lang="ts">
  import { useGesture } from 'one-touch/vue'
  import { ref, shallowRef } from 'vue'

  const count = ref(0)
  const surface = shallowRef<HTMLElement | null>(null)
  useGesture({
    target: surface,
    onTap: () => count.value++,
  })
  </script>

  <template>
    <div ref="surface">{{ count }}</div>
  </template>
  ```

- **相关链接**

  [UseGestureOptions](#use-gesture-options) · [vGesture](#v-gesture) · [Vue 集成](../packages/vue.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/vue/src/core.ts)

## UseGestureOptions {#use-gesture-options}

配置 Vue 预设手势和可选的浏览器目标元素。

- **导入** `one-touch/vue`、`@one-touch/vue`

- **类型**

  ```ts
  type UseGestureOptions<
    TRaw = unknown,
    TPlugins extends readonly PluginRegistration[] = readonly [],
    TOnly extends NonNullable<
      import('@one-touch/bindings').UseGestureOptions['only']
    > = NonNullable<import('@one-touch/bindings').UseGestureOptions['only']>,
  > = import('@one-touch/bindings').UseGestureOptions<TRaw, TPlugins, TOnly> & {
    target?: MaybeRefOrGetter<GestureTarget | null | undefined>
  }
  ```

- **详细信息**

  Vue 在渲染后跟踪目标变化。替换元素时移除旧监听器。目标变为 `null` 或 `undefined` 时解除绑定。使用返回的回调引用或组件事件处理函数时，省略该字段。

- **示例**

  ```ts
  import type { UseGestureOptions } from 'one-touch/vue'
  import { shallowRef } from 'vue'

  const surface = shallowRef<HTMLElement | null>(null)
  const options: UseGestureOptions = {
    target: () => surface.value,
  }
  ```

- **相关链接**

  [useGesture()](#use-gesture) · [GestureTarget](./dom-types.md#gesture-target) · [Vue 集成](../packages/vue.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/vue/src/types.ts)

## usePluginGesture() {#use-plugin-gesture}

在 Vue 组件中安装指定的识别器。

- **导入** `one-touch/vue`、`@one-touch/vue`

- **类型**

  ```ts
  function usePluginGesture<
    const TPlugins extends readonly PluginRegistration[],
    TRaw = unknown,
  >(
    options: MaybeRefOrGetter<PluginGestureOptions<TPlugins, TRaw>>,
  ): GestureBinding<TRaw, TPlugins, false>
  ```

- **参数**

  - `options` 稳定的插件元组、配置和事件回调。
  - `options.target` 可选的元素、模板引用或 getter。配置对象本身也支持 ref 或 getter。

- **返回值**

  返回组件事件处理函数、会话控制接口和可绑定模板的回调引用。

- **示例**

  ```ts
  import { createTap } from 'one-touch/recognizers'
  import { usePluginGesture } from 'one-touch/vue'
  const plugins = [createTap()] as const
  function useTap(surface: HTMLElement) {
    return usePluginGesture({
      target: surface,
      plugins,
      onTap: event => console.log(event.center),
    })
  }
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [PluginGestureOptions](#plugin-gesture-options) · [GestureTarget](./dom-types.md#gesture-target) · [GestureBinding](./vue.md#gesture-binding) · [包文档](../packages/vue.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/vue/src/controller.ts)

## PluginGestureOptions {#plugin-gesture-options}

配置 Vue 显式插件元组和可选的浏览器目标元素。

- **导入** `one-touch/vue`、`@one-touch/vue`

- **类型**

  ```ts
  type PluginGestureOptions<
    TPlugins extends readonly PluginRegistration[],
    TRaw = unknown,
  > = import('@one-touch/bindings').PluginGestureOptions<TPlugins, TRaw> & {
    target?: MaybeRefOrGetter<GestureTarget | null | undefined>
  }
  ```

- **详细信息**

  顶层 `target` 指定元素，`options.target` 配置名为 `target` 的插件。Vue 在渲染后跟踪目标变化。替换元素时移除旧监听器。目标变为 `null` 或 `undefined` 时解除绑定。使用返回的回调引用或组件事件处理函数时，省略该字段。

- **示例**

  ```ts
  import { createTap } from 'one-touch/recognizers'
  import type { PluginGestureOptions } from 'one-touch/vue'
  import { shallowRef } from 'vue'

  const surface = shallowRef<HTMLElement | null>(null)
  const plugins = [createTap()] as const
  const options: PluginGestureOptions<typeof plugins> = {
    plugins,
    target: () => surface.value,
  }
  ```

- **相关链接**

  [usePluginGesture()](#use-plugin-gesture) · [GestureTarget](./dom-types.md#gesture-target) · [Vue 集成](../packages/vue.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/vue/src/types.ts)

## vGesture {#v-gesture}

使用 Vue 自定义指令为元素绑定手势。

- **导入** `one-touch/vue`、`@one-touch/vue`

- **类型**

  ```ts
  const vGesture: ObjectDirective<
    GestureTarget,
    import('@one-touch/bindings').UseGestureOptions | undefined
  >
  ```

- **指令值**

  使用共享手势配置设置回调和识别阈值。指令直接绑定所在元素，具名字段 `target` 供 `useGesture` 和 `usePluginGesture` 使用。省略指令值时使用默认配置。

- **详细信息**

  在 `<script setup>` 中导入 `vGesture` 后，即可在模板使用 `v-gesture`。多个元素可以共享同一份配置，各自独立跟踪触点。Vue 卸载元素时会停止监听并释放对应的控制器。

- **示例**

  ```vue
  <script setup lang="ts">
  import { vGesture } from 'one-touch/vue'
  import type { UseGestureOptions } from 'one-touch/vue'

  const options: UseGestureOptions = {
    onTap: frame => console.log(frame.center),
  }
  </script>

  <template>
    <div v-gesture="options">A</div>
    <div v-gesture="options">B</div>
  </template>
  ```

- **相关链接**

  [useGesture()](#use-gesture) · [Vue 集成](../packages/vue.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/vue/src/directive.ts)

## GestureBinding {#gesture-binding}

描述 Vue 会话控制接口和模板引用。

- **导入** `one-touch/vue`、`@one-touch/vue`

- **类型**

  ```ts
  type GestureBinding<
    TRaw = unknown,
    TPlugins extends readonly PluginRegistration[] = readonly [],
    TPreset extends boolean = true,
    TOnly extends NonNullable<
      import('@one-touch/bindings').UseGestureOptions['only']
    > = NonNullable<import('@one-touch/bindings').UseGestureOptions['only']>,
  > = Omit<
    import('@one-touch/bindings').GestureBinding<
      TRaw,
      TPlugins,
      TPreset,
      TOnly
    >,
    'ref'
  > & {
    readonly ref: (target: TemplateTarget | GestureTarget) => void
  }
  ```

- **详细信息**

  `ref` 接收元素并建立绑定，收到 `null` 或非元素组件引用时解除绑定。

- **示例**

  ```ts
  import type { GestureBinding } from 'one-touch/vue'

  function detach(binding: GestureBinding) {
    binding.ref(null)
  }
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [GestureTarget](./dom-types.md#gesture-target) · [包文档](../packages/vue.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/vue/src/types.ts)
