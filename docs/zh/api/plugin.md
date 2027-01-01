---
outline: 2
pageClass: api-detail
---

# 插件定义 {#overview}

## definePlugin() {#define-plugin}

创建带协议标记的插件注册对象。

- **导入** `one-touch/plugin`、`@one-touch/plugin`

- **类型**

  ```ts
  function definePlugin<
    const Name extends string,
    Events extends Record<string, unknown>,
    Defaults extends PluginDefaults<Name> | undefined = undefined,
    Factory = never,
    Resolved = MergedOptions<
      Name,
      Defaults,
      PluginOptions<Name, Defaults, Factory>
    >,
    Hooks = unknown,
    const Requires extends readonly PluginDependency[] = readonly [],
    const Optional extends readonly PluginDependency[] = readonly [],
  >(
    definition: Omit<
      PluginDefinition<
        Name,
        keyof Events & string,
        Defaults,
        Resolved,
        PluginOptions<Name, Defaults, Factory>,
        Events,
        Hooks,
        Requires,
        Optional
      >,
      'events' | 'options'
    > & {
      events: {
        [K in keyof Events]: K extends OwnedEvent<Name>
          ? ReturnType<typeof event<Events[K]>>
          : never
      }
      options?: Name extends keyof GestureOptionsMap
        ? GestureOptionsMap[Name]
        : Factory & (Defaults extends object ? Partial<Defaults> : unknown)
    },
  ): PluginDefinition<
    Name,
    keyof Events & string,
    Defaults,
    Resolved,
    PluginOptions<Name, Defaults, Factory>,
    Events,
    Extension<Hooks>,
    Requires,
    Optional
  > & {
    readonly protocol: typeof PLUGIN_PROTOCOL
    readonly eventTypes?: Events
  }
  function definePlugin<
    const Name extends string,
    const E extends EventName & OwnedEvent<Name>,
    Defaults extends PluginDefaults<Name> | undefined = undefined,
    Resolved = MergedOptions<Name, Defaults>,
    Hooks = unknown,
    const Requires extends readonly PluginDependency[] = readonly [],
    const Optional extends readonly PluginDependency[] = readonly [],
  >(
    definition: PluginDefinition<
      Name,
      E,
      Defaults,
      Resolved,
      PluginOptions<Name, Defaults>,
      GestureEventMap,
      Hooks,
      Requires,
      Optional
    >,
  ): GesturePlugin<
    Name,
    E,
    Defaults,
    Resolved,
    Extension<Hooks>,
    Requires,
    Optional
  >
  ```

- **参数**

  - `definition` 事件声明和每个管理器的初始化逻辑。

- **详细信息**

  事件字典通过 `event<T>()` 推导局部载荷类型。事件数组使用 `GestureEventMap` 中的名称。只观察输入的插件可传入 `events: []`。注册对象按声明顺序保存事件名称，每次安装时执行 `setup`。

- **示例**

  ```ts
  import { definePlugin, event } from 'one-touch/plugin'
  const steps = definePlugin({
    name: 'steps',
    events: { step: event<number>() },
    setup: ({ emit }) => ({ onStart: frame => emit('step', frame.center.x) }),
  })
  ```

- **相关链接**

  [PluginDependency](./plugin.md#plugin-dependency) · [PluginDefinition](./plugin.md#plugin-definition) · [GestureOptionsMap](./plugin-registry.md#gesture-options-map) · [PLUGIN_PROTOCOL](./plugin.md#plugin-protocol) · [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/core.ts)

## event() {#event}

声明局部事件的载荷类型。

- **导入** `one-touch/plugin`、`@one-touch/plugin`

- **类型**

  ```ts
  function event<Payload>(): (payload: Payload) => Payload
  ```

- **详细信息**

  插件收集事件名称时丢弃该类型标记，无需创建实际事件样本。

- **示例**

  ```ts
  import { event } from 'one-touch/plugin'
  const events = { step: event<{ distance: number }>() }
  ```

- **相关链接**

  [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/core.ts)

## PLUGIN_PROTOCOL {#plugin-protocol}

标记插件与管理器共享的运行时协议版本。

- **导入** `one-touch/plugin`、`@one-touch/plugin`

- **类型**

  ```ts
  const PLUGIN_PROTOCOL: 1
  ```

- **详细信息**

  使用插件定义函数时会自动附加此标记。

- **示例**

  ```ts
  import { PLUGIN_PROTOCOL } from 'one-touch/plugin'

  console.log(PLUGIN_PROTOCOL)
  ```

- **相关链接**

  [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/constants.ts)

## GesturePlugin {#gesture-plugin}

描述可重复安装的手势插件。

- **导入** `one-touch/plugin`、`@one-touch/plugin`

- **类型**

  ```ts
  interface GesturePlugin<
    Name extends string,
    Event extends string,
    Defaults extends PluginDefaults<Name> | undefined = undefined,
    Resolved = MergedOptions<Name, Defaults>,
    Hooks = unknown,
    Requires extends readonly PluginDependency[] = readonly [],
    Optional extends readonly PluginDependency[] = readonly [],
  > extends PluginDefinition<
    Name,
    Event,
    Defaults,
    Resolved,
    PluginOptions<Name, Defaults>,
    GestureEventMap,
    Hooks,
    Requires,
    Optional
  > {
    readonly protocol: typeof PLUGIN_PROTOCOL
  }
  ```

- **详细信息**

  每次安装都创建独立状态，注册对象携带协议标记。

- **成员**

  - `protocol` 插件与管理器之间的运行时协议版本。

- **示例**

  ```ts
  import type { GesturePlugin } from 'one-touch/plugin'

  type TapProtocol = GesturePlugin<'tap', 'tap'>['protocol']
  ```

- **相关链接**

  [PluginDependency](./plugin.md#plugin-dependency) · [PluginDefinition](./plugin.md#plugin-definition) · [GestureEventMap](./plugin-registry.md#gesture-event-map) · [PLUGIN_PROTOCOL](./plugin.md#plugin-protocol) · [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/plugin.ts)

## PluginDefinition {#plugin-definition}

定义插件注册前的声明结构。

- **导入** `one-touch/plugin`、`@one-touch/plugin`

- **类型**

  ```ts
  interface PluginDefinition<
    Name extends string,
    Event extends string,
    Defaults extends PluginDefaults<Name> | undefined = undefined,
    Resolved = MergedOptions<Name, Defaults>,
    Options = PluginOptions<Name, Defaults>,
    Events = GestureEventMap,
    Hooks = unknown,
    Requires extends readonly PluginDependency[] = readonly [],
    Optional extends readonly PluginDependency[] = readonly [],
  > {
    readonly name: Name
    readonly requires?: Requires
    readonly optional?: Optional
    readonly events: readonly Event[]
    readonly enabled?:
      | boolean
      | ((frame: GestureFrame, options: Resolved) => boolean)
    readonly apply?: (frame: GestureFrame, options: Resolved) => boolean
    readonly options?: Options
    readonly defaults?: Defaults
    readonly mergeOptions?: (current: Options, patch: Options) => Options
    readonly meta?: PluginMeta
    readonly resolveOptions?: (
      options: MergedOptions<Name, Defaults, Options>,
    ) => Resolved
    setup: (
      context: PluginContext<
        Name,
        Event,
        unknown,
        Resolved,
        Events,
        Requires,
        Optional
      >,
    ) => PluginHooks<unknown>
      & Hooks
      & (Name extends keyof GestureExtensionMap
        ? {
            extension: GestureExtensionMap[Name]
          }
        : unknown)
  }
  ```

- **详细信息**

  描述名称、事件、依赖、默认配置和初始化函数。

- **成员**

  - `name` 唯一插件名。
  - `requires` 必需依赖。
  - `optional` 可选依赖。
  - `events` 插件拥有的事件。
  - `enabled` 初始启用状态。
  - `apply` 插件适用条件。
  - `options` 工厂配置。
  - `defaults` 默认配置。
  - `meta` 插件元数据。
  - `mergeOptions` 合并配置时保持输入不变。补丁等价时返回原对象，保留待处理的手势。
  - `resolveOptions` 解析并校验合并后的配置。
  - `setup` 创建实例处理钩子。

- **示例**

  ```ts
  import type { PluginDefinition } from 'one-touch/plugin'

  type Setup = PluginDefinition<'tap', 'tap'>['setup']
  ```

- **相关链接**

  [GestureEventMap](./plugin-registry.md#gesture-event-map) · [PluginDependency](./plugin.md#plugin-dependency) · [GestureFrame](./core.md#gesture-frame) · [PluginMeta](./plugin.md#plugin-meta) · [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/plugin.ts)

## PluginMeta {#plugin-meta}

为插件提供说明、版本和标签。

- **导入** `one-touch/plugin`、`@one-touch/plugin`

- **类型**

  ```ts
  interface PluginMeta {
    readonly description?: string
    readonly version?: string
    readonly tags?: readonly string[]
  }
  ```

- **详细信息**

  供文档展示和调试工具识别插件用途。

- **成员**

  - `description` 插件用途说明。
  - `version` 插件版本。
  - `tags` 检索和分类标签。

- **示例**

  ```ts
  import type { PluginMeta } from 'one-touch/plugin'

  const meta: PluginMeta = { tags: ['press'] }
  ```

- **相关链接**

  [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/plugin.ts)

## PluginDependency {#plugin-dependency}

声明插件依赖。

- **导入** `one-touch/plugin`、`@one-touch/plugin`

- **类型**

  ```ts
  type PluginDependency =
    | string
    | {
        readonly name: string
        readonly events: readonly string[]
        setup: (context: never) => unknown
      }
  ```

- **详细信息**

  传入注册对象可保留局部类型推导，也可按注册表中的名称引用。

- **示例**

  ```ts
  import type { PluginDependency } from 'one-touch/plugin'

  const required: PluginDependency = 'tap'
  ```

- **相关链接**

  [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/plugin.ts)
