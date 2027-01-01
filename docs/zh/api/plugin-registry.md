---
outline: 2
pageClass: api-detail
---

# 类型注册表 {#overview}

## EventName {#event-name}

表示当前编译环境中可用的公开事件名。

- **导入** `one-touch/plugin`、`@one-touch/plugin`

- **类型**

  ```ts
  type EventName = Extract<keyof GestureEventMap, string>
  ```

- **详细信息**

  扩展 `GestureEventMap` 后会包含新增的字符串键。

- **示例**

  ```ts
  import type { EventName } from 'one-touch/plugin'

  const event: EventName = 'tap'
  ```

- **相关链接**

  [GestureEventMap](./plugin-registry.md#gesture-event-map) · [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/plugin.ts)

## GestureEventMap {#gesture-event-map}

将公开事件名称映射到载荷类型。

- **导入** `one-touch/plugin`、`@one-touch/plugin`

- **类型**

  ```ts
  interface GestureEventMap<TRaw = unknown> extends BuiltinEvents<TRaw> {}
  ```

- **详细信息**

  通过模块扩充为自定义事件补充载荷定义。

- **示例**

  ```ts
  import type { GestureEventMap } from 'one-touch/plugin'

  type TapPayload = GestureEventMap['tap']
  ```

- **相关链接**

  [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/plugin.ts)

## GestureExtensionMap {#gesture-extension-map}

将插件名称映射到实例扩展类型。

- **导入** `one-touch/plugin`、`@one-touch/plugin`

- **类型**

  ```ts
  interface GestureExtensionMap {}
  ```

- **详细信息**

  扩充后可按名称读取插件安装时提供的方法。

- **示例**

  ```ts
  import type { GestureExtensionMap } from 'one-touch/plugin'

  type InstalledExtensions = keyof GestureExtensionMap
  ```

- **相关链接**

  [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/plugin.ts)

## GestureOptionsMap {#gesture-options-map}

将插件名称映射到配置类型。

- **导入** `one-touch/plugin`、`@one-touch/plugin`

- **类型**

  ```ts
  interface GestureOptionsMap
    extends Omit<BuiltinOptions, 'doubleTap'>, AdvancedOptions {
    tap: BuiltinOptions['tap'] & Partial<Pick<BuiltinOptions, 'doubleTap'>>
  }
  ```

- **详细信息**

  内置和进阶配置已经注册，自定义插件可通过模块扩充添加选项。

- **示例**

  ```ts
  import type { GestureOptionsMap } from 'one-touch/plugin'

  type SwipeOptions = GestureOptionsMap['swipe']
  ```

- **相关链接**

  [BuiltinOptions](./plugin-options.md#builtin-options) · [AdvancedOptions](./plugin-options.md#advanced-options) · [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/plugin.ts)

## GesturePluginMap {#gesture-plugin-map}

限定指定插件可以发出的事件名。

- **导入** `one-touch/plugin`、`@one-touch/plugin`

- **类型**

  ```ts
  interface GesturePluginMap {}
  ```

- **详细信息**

  通过模块扩充将插件名称映射到事件名联合类型。

- **示例**

  ```ts
  import type { GesturePluginMap } from 'one-touch/plugin'

  type RegisteredPlugins = keyof GesturePluginMap
  ```

- **相关链接**

  [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/plugin.ts)
