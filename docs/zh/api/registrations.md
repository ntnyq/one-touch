---
outline: 2
pageClass: api-detail
---

# 插件注册 {#overview}

## validatePlugins() {#validate-plugins}

在安装前检查插件声明、依赖关系和组合规则。

- **导入** `one-touch/manager`、`@one-touch/manager`

- **类型**

  ```ts
  function validatePlugins(
    plugins: readonly PluginRegistration[],
    rules?: readonly CompositionRule[],
  ): readonly PluginDiagnostic[]
  ```

- **详细信息**

  按安装顺序传入完整插件列表。`rules` 默认为 `[]`。校验保留两个数组的内容和顺序，不执行 `resolveOptions` 和 `setup`。空数组表示声明通过校验。协议、描述对象或命名有误时，先修正这些问题，再次调用以检查依赖和规则。

- **示例**

  ```ts
  import { createRaceRule, validatePlugins } from 'one-touch/manager'
  import { createPan, createSwipe } from 'one-touch/recognizers'

  const plugins = [createPan(), createSwipe()] as const
  const rules = [createRaceRule('pan', 'swipe')]
  const issues = validatePlugins(plugins, rules) // []
  ```

- **相关链接**

  [PluginDiagnostic](#plugin-diagnostic) · [CompositionRule](./composition.md#composition-rule) · [createManager()](./manager.md#create-manager) · [包文档](../packages/manager.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/diagnostics.ts)

## PluginDiagnostic {#plugin-diagnostic}

通过错误码、插件位置、冲突键或依赖路径定位注册问题。

- **导入** `one-touch/manager`、`@one-touch/manager`

- **类型**

  ```ts
  interface PluginDiagnostic {
    readonly code: (typeof REGISTRATION_ERROR)[keyof typeof REGISTRATION_ERROR]
    readonly message: string
    readonly plugin?: string
    readonly pluginIndex?: number
    readonly relatedPlugin?: string
    readonly relatedIndex?: number
    readonly key?: string
    readonly path?: readonly string[]
    readonly required?: boolean
    readonly ruleIndex?: number
  }
  ```

- **详细信息**

  按 `code` 中的[稳定错误码](../develop/plugin-api.md#registration-diagnostics)处理问题，用 `message` 展示说明。`plugin` 表示注册项或规则成员，`relatedPlugin` 表示冲突键的所有者或依赖提供方。`pluginIndex`、`relatedIndex` 和 `ruleIndex` 从 0 开始，没有对应位置时省略。

  `key` 表示冲突的插件名、事件名或回调名。`path` 从使用方指向提供方，循环路径以起点名称结束。`required` 为 `true` 时对应 `requires`，为 `false` 时对应 `optional`。

- **示例**

  ```ts
  import { validatePlugins } from 'one-touch/manager'
  import type { PluginDiagnostic } from 'one-touch/manager'
  import { createPan } from 'one-touch/recognizers'

  const issues: readonly PluginDiagnostic[] = validatePlugins([
    createPan(),
    createPan(),
  ])
  const duplicate = issues.find(issue => issue.code === 'duplicate-plugin')
  const index = duplicate?.pluginIndex // 1
  ```

- **相关链接**

  [validatePlugins()](#validate-plugins) · [PluginRegistration](#plugin-registration) · [包文档](../packages/manager.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/types.ts)

## PluginInspection {#plugin-inspection}

查询已安装的插件、依赖关系和生效配置。

- **导入** `@one-touch/manager`

- **类型**

  ```ts
  interface PluginInspection<P extends PluginRegistration, TAbsent = never> {
    getPlugins():
      | readonly Pick<P, 'name' | 'events' | 'protocol' | 'meta'>[]
      | TAbsent
    getDependencyGraph():
      | {
          readonly nodes: readonly P['name'][]
          readonly edges: readonly DependencyEdge[]
        }
      | TAbsent
    getPluginOptions<Name extends P['name']>(
      name: Name,
    ): Settings<P>[Name] | TAbsent
  }
  ```

- **详细信息**

  `P` 为注册描述对象的联合类型。管理器使用 `TAbsent` 的默认值 `never`，框架绑定在挂载前和卸载后返回 `undefined`。每次查询都返回独立快照。清单按注册顺序排列，依赖边从使用方指向提供方。配置包含 `defaults`、`factory`、`overrides` 和 `resolved`。管理器已挂载时查询未知名称会抛出异常。

- **示例**

  ```ts
  import { createManager } from '@one-touch/manager'
  import type { PluginInspection } from '@one-touch/manager'
  import { createPan } from 'one-touch/recognizers'

  const pan = createPan()
  const manager = createManager({ plugins: [pan] })
  const queries: PluginInspection<typeof pan> = manager
  const settings = queries.getPluginOptions('pan').resolved
  manager.destroy()
  ```

- **相关链接**

  [GestureManager](./manager.md#gesture-manager) · [GestureBinding](./bindings.md#gesture-binding) · [包文档](../packages/manager.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/inspection.ts)

## CheckedPlugins {#checked-plugins}

检查插件元组的依赖顺序、事件归属和回调名冲突。

- **导入** `@one-touch/manager`

- **类型**

  ```ts
  type CheckedPlugins<
    Plugins extends readonly PluginRegistration[],
    Prefix extends readonly PluginRegistration[] = readonly [],
  > = Plugins & NoInfer<CheckRegistrations<readonly [...Prefix, ...Plugins]>>
  ```

- **详细信息**

  `Prefix` 表示预先安装的插件。类型检查覆盖 `Prefix` 和 `Plugins` 的依赖顺序、插件名、事件名与生成的回调名，只从 `Plugins` 推导追加项。

  例如，`step` 和 `Step` 都生成 `onStep`。名为 `onStep` 的插件可通过 `options.onStep` 配置，与回调互不影响。`onInput` 由会话保留。详见[冲突示例与处理方式](../develop/plugin-api.md#event-conflicts)。

- **示例**

  ```ts
  import type { CheckedPlugins } from '@one-touch/manager'
  import { createPan, createTap } from 'one-touch/recognizers'

  const prefix = [createTap()] as const
  const extra = [createPan()] as const
  const checked: CheckedPlugins<typeof extra, typeof prefix> = extra
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [包文档](../packages/manager.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/types.ts)

## PluginEvents {#plugin-events}

提取指定插件的事件和载荷映射。

- **导入** `@one-touch/manager`

- **类型**

  ```ts
  type PluginEvents<P extends PluginRegistration, TRaw = unknown> = {
    [K in P['events'][number]]: EventPayload<P, K, TRaw>
  }
  ```

- **详细信息**

  一个插件发出多个事件时可以按事件名分别读取类型。

- **示例**

  ```ts
  import type { PluginEvents } from '@one-touch/manager'
  import { createTap } from 'one-touch/recognizers'
  type TapEvents = PluginEvents<ReturnType<typeof createTap>>
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [包文档](../packages/manager.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/types.ts)

## PluginRegistration {#plugin-registration}

描述管理器接受的异构插件注册项。

- **导入** `@one-touch/manager`

- **类型**

  ```ts
  type PluginRegistration = {
    readonly protocol: typeof PLUGIN_PROTOCOL
    readonly name: string
    readonly requires?: readonly PluginDependency[]
    readonly optional?: readonly PluginDependency[]
    readonly events: readonly string[]
    readonly enabled?:
      | boolean
      | ((frame: GestureFrame, options: never) => boolean)
    readonly apply?: (frame: GestureFrame, options: never) => boolean
    readonly options?: unknown
    readonly defaults?: object | undefined
    readonly mergeOptions?: (current: never, patch: never) => unknown
    readonly meta?: PluginMeta
    readonly resolveOptions?: (options: never) => unknown
    setup: (context: never) => PluginHooks<unknown> & {
      extension?: unknown
    }
  }
  ```

- **详细信息**

  适合约束通用适配器中的插件元组。

- **示例**

  ```ts
  import type { PluginRegistration } from '@one-touch/manager'

  const names = (plugins: readonly PluginRegistration[]) =>
    plugins.map(plugin => plugin.name)
  ```

- **相关链接**

  [PLUGIN_PROTOCOL](./plugin.md#plugin-protocol) · [PluginDependency](./plugin.md#plugin-dependency) · [GestureFrame](./core.md#gesture-frame) · [PluginMeta](./plugin.md#plugin-meta) · [包文档](../packages/manager.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/types.ts)
