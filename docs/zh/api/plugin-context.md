---
outline: 2
pageClass: api-detail
---

# 生命周期与回调 {#overview}

## PluginContext {#plugin-context}

为当前插件实例提供管理器服务。

- **导入** `one-touch/plugin`、`@one-touch/plugin`

- **类型**

  ```ts
  interface PluginContext<
    Name extends string,
    Event extends string,
    TRaw,
    Options = PluginOptions<Name> | undefined,
    Events = GestureEventMap<TRaw>,
    Requires extends readonly PluginDependency[] = readonly [],
    Optional extends readonly PluginDependency[] = readonly [],
  > {
    getExtension: <
      K extends keyof DependencyExtensions<Requires[number] | Optional[number]>,
    >(
      name: K,
    ) =>
      | DependencyExtensions<Requires[number] | Optional[number]>[K]
      | (K extends keyof DependencyExtensions<Requires[number]>
          ? never
          : undefined)
    subscribe: <K extends DependencyEvent<Requires[number] | Optional[number]>>(
      name: K,
      listener: (
        payload: DependencyPayload<
          Requires[number] | Optional[number],
          NoInfer<K>,
          TRaw
        >,
      ) => void,
    ) => () => void
    readonly options: Options
    onReset: (run: () => void) => void
    onDispose: (run: () => void) => void
    isEventNeeded: (name: Event) => boolean
    emit: <K extends Event>(
      name: K,
      payload: Events[NoInfer<K> & keyof Events],
    ) => void
    debug: (label: string, value: PluginDebugValue) => void
    fail: (reason?: string) => void
    schedule: (delayMs: number, run: () => void) => () => void
    getShared: <TValue>(initialize: () => TValue) => TValue
  }
  ```

- **详细信息**

  通过上下文发出事件、访问依赖、注册清理函数或调度定时任务。

- **成员**

  - `getExtension` 读取已声明依赖的实例扩展。
  - `subscribe` 订阅插件事件。
  - `options` 当前实例解析后的配置。
  - `onReset` 注册重置回调。
  - `onDispose` 注册销毁回调。
  - `isEventNeeded` 查询是否需要生成指定事件。
  - `emit` 发送已声明的事件。
  - `debug` 记录诊断标量。
  - `fail` 报告识别失败。
  - `schedule` 调度延迟任务并返回取消函数。
  - `getShared` 读取同一管理器内共享的状态。

- **示例**

  ```ts
  import type { PluginContext } from 'one-touch/plugin'

  type Schedule = PluginContext<'tap', 'tap', unknown>['schedule']
  ```

- **相关链接**

  [GestureEventMap](./plugin-registry.md#gesture-event-map) · [PluginDependency](./plugin.md#plugin-dependency) · [PluginDebugValue](./plugin-context.md#plugin-debug-value) · [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/plugin.ts)

## PluginHooks {#plugin-hooks}

描述 `setup` 返回的会话处理钩子。

- **导入** `one-touch/plugin`、`@one-touch/plugin`

- **类型**

  ```ts
  interface PluginHooks<TRaw> {
    readonly blockNative?: {
      readonly panX?: boolean
      readonly panY?: boolean
      readonly pinchZoom?: boolean
      readonly doubleTapZoom?: boolean
    }
    onFrame?: (frame: GestureFrame<TRaw>) => void
    onStart?: (frame: GestureFrame<TRaw>) => void
    onMove?: (frame: GestureFrame<TRaw>) => void
    onEnd?: (frame: GestureFrame<TRaw>) => void
    onCancel?: (frame: GestureFrame<TRaw>) => void
    readonly shouldPreserveOnRelease?: boolean
    reset?(): void
    destroy?(): void
  }
  ```

- **详细信息**

  分别处理各输入阶段，在重置或销毁时释放状态。

- **成员**

  - `blockNative` 按需将横向滚动、纵向滚动、双指缩放或双击缩放留给插件。 在 `setup` 返回的钩子中用 `blockNative` 声明插件需要接管的原生行为。例如 `blockNative: { panX: true }` 将横向拖动留给插件。可根据解析后的配置生成声明。省略的字段不限制浏览器行为。
  - `onFrame` 处理输入帧。
  - `onStart` 处理会话首帧。
  - `onMove` 处理移动。
  - `onEnd` 处理最后一次正常抬起。
  - `onCancel` 仅在整个会话取消时调用。局部取消通过 `onFrame` 传递。
  - `shouldPreserveOnRelease` 正常抬指且未发出事件时保留匹配历史。当前轮次失败只取消本轮任务，上一轮已胜出的识别器仍可完成延迟确认。
  - `reset` 重置识别状态。
  - `destroy` 释放插件资源。

- **示例**

  ```ts
  import type { PluginHooks } from 'one-touch/plugin'

  const hooks: PluginHooks<unknown> = {
    onFrame: frame => console.log(frame.center),
  }
  ```

- **相关链接**

  [GestureFrame](./core.md#gesture-frame) · [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/plugin.ts)

## PluginDebugValue {#plugin-debug-value}

限定调试记录中允许保存的标量。

- **导入** `one-touch/plugin`、`@one-touch/plugin`

- **类型**

  ```ts
  type PluginDebugValue = string | number | boolean | null
  ```

- **详细信息**

  使用原始值记录诊断数据，避免持有原生事件或插件实例。

- **示例**

  ```ts
  import type { PluginDebugValue } from 'one-touch/plugin'

  const velocity: PluginDebugValue = 0.5
  ```

- **相关链接**

  [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/plugin.ts)

## CallbackName {#callback-name}

将事件名转换为对应的回调属性名。

- **导入** `@one-touch/plugin`

- **类型**

  ```ts
  type CallbackName<K extends string> =
    `${typeof CALLBACK_PREFIX}${Capitalize<K>}`
  ```

- **详细信息**

  例如 `tap` 对应 `onTap`。

- **示例**

  ```ts
  import type { CallbackName } from '@one-touch/plugin'

  const callback: CallbackName<'tap'> = 'onTap'
  ```

- **相关链接**

  [CALLBACK_PREFIX](./plugin-context.md#callback-prefix) · [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/callbacks.ts)

## GestureCallbacks {#gesture-callbacks}

从事件载荷映射推导可选的回调属性。

- **导入** `@one-touch/plugin`

- **类型**

  ```ts
  type GestureCallbacks<Events> = {
    [K in keyof Events & string as CallbackName<K>]?: (event: Events[K]) => void
  }
  ```

- **详细信息**

  每个回调接收对应事件的载荷。

- **示例**

  ```ts
  import type { GestureCallbacks } from '@one-touch/plugin'

  const handlers: GestureCallbacks<{ step: number }> = {
    onStep: value => console.log(value),
  }
  ```

- **相关链接**

  [CallbackName](./plugin-context.md#callback-name) · [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/callbacks.ts)

## CALLBACK_PREFIX {#callback-prefix}

定义从事件名称生成回调名称时使用的前缀。

- **导入** `@one-touch/plugin`

- **类型**

  ```ts
  const CALLBACK_PREFIX = 'on'
  ```

- **详细信息**

  事件名首字母大写后与前缀拼接。

- **示例**

  ```ts
  import { CALLBACK_PREFIX } from '@one-touch/plugin'

  console.log(CALLBACK_PREFIX + 'Tap')
  ```

- **相关链接**

  [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/constants.ts)
