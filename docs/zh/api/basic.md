---
outline: 2
pageClass: api-detail
---

# 基础手势 {#overview}

## createGesture() {#create-gesture}

为一个交互区域创建手势管理器，自动安装内置识别器。

- **导入** `one-touch`

- **类型**

  ```ts
  function createGesture<
    TRaw = unknown,
    const TPlugins extends readonly PluginRegistration[] = readonly [],
    const TOnly extends PresetSelection = PresetSelection,
  >(
    options: GestureOptions<TRaw, TPlugins, TOnly> & { plugins: TPlugins },
  ): GestureManager<PresetPlugins<TPlugins, TOnly>, TRaw>
  function createGesture<
    TRaw = unknown,
    const TOnly extends PresetSelection = PresetSelection,
  >(
    options?: GestureOptions<TRaw, readonly [], TOnly>,
  ): GestureManager<PresetPlugins<readonly [], TOnly>, TRaw>
  ```

- **参数**

  通过 `options` 设置识别阈值和回调。用 `mapPoint` 转换输入坐标，用 `plugins` 追加识别器。

  在顶层设置 `pointerCancel: 'contact'`，在 `pan` 中设置 `resumeAfterMultiTouch: true`。 [按触点取消与连续拖动](../guide/api.md#contact-cancellation)

- **返回值**

  返回手势管理器。调用 `feed()` 传入触点快照，调用 `subscribe()` 监听事件，使用完毕后调用 `destroy()` 释放资源。

- **详细信息**

  根入口 `one-touch` 将 `one-touch/recognizers` 的 `createBasicGesture` 重命名为 `createGesture`。内置识别器先于追加的插件处理输入。只需跟踪触点时，可使用 [one-touch/core 的 createSession()](./core.md#create-session)。

  通过 `only: ['pan', 'tap']` 选择内置识别器。省略 `only` 时安装全部九个，传入 `[]` 时仅安装追加的插件。选择 `tap` 即可监听单击和双击。名称顺序不影响派发顺序。

- **示例**

  ```ts
  import { createGesture, INPUT_TYPE } from 'one-touch'

  const gesture = createGesture({
    only: ['tap'],
    onTap: frame => console.log(frame.center),
  })
  const point = { id: 1, x: 24, y: 36 }
  gesture.feed({
    type: INPUT_TYPE.start,
    timeStamp: 0,
    points: [point],
    changedPoints: [point],
  })
  gesture.feed({
    type: INPUT_TYPE.end,
    timeStamp: 80,
    points: [],
    changedPoints: [point],
  })
  gesture.destroy()
  ```

- **相关链接**

  [createManager()](./manager.md#create-manager) · [GestureFrame](./core.md#gesture-frame) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/core.ts)

## createBasicGesture() {#create-basic-gesture}

创建带内置识别器的管理器。

- **导入** `one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  function createBasicGesture<
    TRaw = unknown,
    const TPlugins extends readonly PluginRegistration[] = readonly [],
    const TOnly extends PresetSelection = PresetSelection,
  >(
    options: GestureOptions<TRaw, TPlugins, TOnly> & { plugins: TPlugins },
  ): GestureManager<PresetPlugins<TPlugins, TOnly>, TRaw>
  function createBasicGesture<
    TRaw = unknown,
    const TOnly extends PresetSelection = PresetSelection,
  >(
    options?: GestureOptions<TRaw, readonly [], TOnly>,
  ): GestureManager<PresetPlugins<readonly [], TOnly>, TRaw>
  ```

- **参数**

  - `options` 内置阈值、附加插件和事件回调。

- **详细信息**

  附加插件按声明顺序安装在预设之后，根入口以 `createGesture` 导出此函数。

  通过 `only: ['pan', 'tap']` 选择内置识别器。省略 `only` 时安装全部九个，传入 `[]` 时仅安装追加的插件。选择 `tap` 即可监听单击和双击。名称顺序不影响派发顺序。

- **示例**

  ```ts
  import { INPUT_TYPE } from 'one-touch/core'
  import { definePlugin } from 'one-touch/plugin'
  import { createBasicGesture } from 'one-touch/recognizers'
  const trace = definePlugin({
    name: 'trace',
    events: [],
    setup: () => ({ onFrame: console.log }),
  })
  const gesture = createBasicGesture({
    plugins: [trace],
    onTap: frame => console.log(frame.center),
  })
  const point = { id: 0, x: 3, y: 4 }
  gesture.feed({
    type: INPUT_TYPE.start,
    points: [point],
    changedPoints: [point],
    timeStamp: 0,
  })
  gesture.feed({
    type: INPUT_TYPE.end,
    points: [],
    changedPoints: [point],
    timeStamp: 80,
  })
  gesture.destroy()
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [GestureOptions](./basic.md#gesture-options) · [GestureManager](./manager.md#gesture-manager) · [包文档](../packages/recognizers.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/core.ts)

## createDefaultPlugins() {#create-default-plugins}

根据配置创建可复用的预设插件元组。

- **导入** `one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  type PresetSelection = readonly (
    | 'tap'
    | 'longPress'
    | 'pan'
    | 'swipe'
    | 'pinch'
    | 'rotate'
    | 'twoFingerPan'
    | 'transform'
    | 'multiTouch'
  )[]

  function createDefaultPlugins<
    const TPlugins extends readonly PluginRegistration[] = readonly [],
    const TOnly extends PresetSelection = PresetSelection,
  >(
    options: PresetOptions<TOnly> & {
      plugins: CheckedPlugins<
        TPlugins,
        PresetPlugins<readonly [], NoInfer<TOnly>>
      >
    },
  ): PresetPlugins<TPlugins, TOnly>
  function createDefaultPlugins<
    const TOnly extends PresetSelection = PresetSelection,
  >(
    options?: PresetOptions<TOnly> & { plugins?: readonly [] },
  ): PresetPlugins<readonly [], TOnly>
  ```

- **参数**

  - `options` 手势阈值以及按安装顺序排列的附加插件。

- **详细信息**

  内置识别器保持原有回调顺序，追加插件排在末尾。TypeScript 会检查追加插件与内置插件的事件名和回调名冲突。

  默认派发顺序为 `tap`、`longPress`、`pan`、`swipe`、`pinch`、`rotate`、`twoFingerPan`、`transform`、`multiTouch`。通过 `only` 选择其中一部分，传入 `[]` 跳过全部内置识别器。`plugins` 始终按声明顺序追加。重复名称、未知名称、非数组值和未选中识别器的阈值配置会抛错。`singleTap` 和 `doubleTap` 是 `tap` 的事件。要配置双击，请选择 `tap` 并传入顶层 `doubleTap`。

- **示例**

  ```ts
  import { createDefaultPlugins } from 'one-touch/recognizers'
  const plugins = createDefaultPlugins({ only: ['pan'], pan: { threshold: 5 } })
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [BuiltinOptions](./plugin-options.md#builtin-options) · [CheckedPlugins](./registrations.md#checked-plugins) · [包文档](../packages/recognizers.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/core.ts)

## GestureOptions {#gesture-options}

配置预设识别器及附加插件。

- **导入** `one-touch`、`one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  type GestureOptions<
    TRaw = unknown,
    TPlugins extends readonly PluginRegistration[] = readonly [],
    TOnly extends PresetSelection = readonly [...PresetSelection],
  > = PresetOptions<TOnly>
    & Omit<
      ManagerOptions<PresetPlugins<TPlugins, NoInfer<TOnly>>, TRaw>,
      'plugins' | 'options'
    > & {
      options?: ManagerOptions<NoInfer<TPlugins>, TRaw>['options'] & {
        [Name in Exclude<keyof BuiltinOptions, 'doubleTap'>]?: never
      }
    } & (TPlugins extends readonly []
      ? {
          plugins?: TPlugins
        }
      : {
          plugins: CheckedPlugins<
            TPlugins,
            PresetPlugins<readonly [], NoInfer<TOnly>>
          >
        })
  ```

- **详细信息**

  [预设配置](#create-default-plugins) 禁止通过变量或内联对象传入嵌套的 `tap.doubleTap`。预设将顶层 `doubleTap` 转换为 `tap` 的工厂配置。更新时使用 `updateOptions({ tap: { doubleTap: { interval: 200 } } })`。只有追加了名为 `doubleTap` 的插件时，才能通过 `options.doubleTap` 配置该插件。

  插件元组参与推导事件回调、配置覆盖项和组合规则。事件与回调名检查包含预设插件。

  默认预设通过顶层字段配置内置手势。`options` 只配置追加的插件，例如 `{ plugins: [edge], pan: { threshold: 8 }, options: { edge: { width: 32 } } }`。

  内联数组和 `as const` 元组按所选名称推导回调、订阅、组合规则、选项和扩展。动态数组只能按元素类型推导，运行时再校验实际名称。若手动指定原始事件类型，可用 `GestureOptions<MyEvent, readonly [], readonly ['tap']>` 同时指定选择范围。

- **示例**

  ```ts
  import type { GestureOptions } from 'one-touch'

  const options: GestureOptions = {
    pan: { threshold: 6 },
    onPan: event => console.log(event.movement),
  }
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [BuiltinOptions](./plugin-options.md#builtin-options) · [ManagerOptions](./manager.md#manager-options) · [CheckedPlugins](./registrations.md#checked-plugins) · [包文档](../packages/recognizers.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/types.ts)
