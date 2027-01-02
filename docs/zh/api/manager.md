---
outline: 2
pageClass: api-detail
---

# 手势管理 {#overview}

## createManager() {#create-manager}

创建独立的输入会话，并安装指定的识别器和组合规则。

- **导入** `one-touch/manager`、`@one-touch/manager`

- **类型**

  ```ts
  function createManager<
    const TPlugins extends readonly PluginRegistration[],
    TRaw = unknown,
  >(config: ManagerOptions<TPlugins, TRaw>): GestureManager<TPlugins, TRaw>
  ```

- **参数**

  `config.plugins` 指定插件及其处理顺序。固定元组会检查[事件名与回调名冲突](./registrations.md#checked-plugins)。`config.rules` 可配置识别器之间的竞争与协作。在 `config.options` 中按插件名传入配置，例如 `options: { tap: { tolerance: 8 } }`。

  `pointerCancel` 默认为 `'session'`，一个触点取消会结束整个会话。设置 `pointerCancel: 'contact'` 后，`cancel` 帧只保留 `points` 中仍在跟踪且未列入 `changedPoints` 的触点。局部取消时 `isLast` 为 `false`。仅含无关 ID 的取消会被忽略。没有剩余触点、`changedPoints` 为空或调用 `cancel()` 时，整个会话结束。 局部取消会触发插件的 `onFrame` 和管理器的 `onInput`。`onCancel` 和会话清理只在整场取消时执行。

- **返回值**

  返回 `GestureManager`。TypeScript 根据插件元组推导可订阅的事件、回调参数和 `extensions` 中的扩展方法。

- **详细信息**

  `subscribe()` 返回取消订阅函数。`once()` 在首次触发时自动取消订阅。调用 `updateOptions()` 可以更新已注册插件的配置。更换插件列表时，销毁旧管理器并创建新实例。

- **示例**

  ```ts
  import { createManager } from 'one-touch/manager'
  import { createTap } from 'one-touch/recognizers'

  const manager = createManager({
    plugins: [createTap()],
    options: { tap: { tolerance: 8 } },
  })
  const stop = manager.subscribe('tap', frame => console.log(frame.center))

  function dispose() {
    stop()
    manager.destroy()
  }
  ```

- **相关链接**

  [createTap()](./recognizers-press.md#create-tap) · [手势组合](../guide/composition.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/core.ts)

## createNestedGesture() {#create-nested-gesture}

使用一次输入绑定按优先级协调多个管理器。

- **导入** `one-touch/manager`、`@one-touch/manager`

- **类型**

  ```ts
  function createNestedGesture<TRaw = unknown>(
    candidates: readonly Candidate<TRaw>[],
    options?: {
      native?: (frame: GestureFrame<TRaw>, delta: Point) => boolean
      reselectOnDirectionChange?: boolean
    },
  ): GestureInstance<TRaw>
  ```

- **参数**

  - `candidates` 按优先级从高到低排列的候选管理器。
  - `options.native` 返回 true 时，宿主接管滚动直至松手。省略时仅在候选管理器之间移交。
  - `options.reselectOnDirectionChange` 反向移动或主轴变化时是否重新检查高优先级候选项，默认为 false。

- **详细信息**

  通常由子区域先处理，拒绝移动时取消当前拥有者，并从上一帧位置启动下一候选者。

- **示例**

  ```ts
  import { createGesture } from 'one-touch'
  import { createNestedGesture } from 'one-touch/manager'
  const child = createGesture(),
    parent = createGesture()
  const session = createNestedGesture(
    [
      { gesture: child, accepts: (_, delta) => delta.x <= 0 },
      { gesture: parent },
    ],
    { native: (_, delta) => Math.abs(delta.y) > Math.abs(delta.x) },
  )
  session.destroy()
  ```

- **相关链接**

  [GestureFrame](./core.md#gesture-frame) · [Point](./math-geometry.md#point) · [包文档](../packages/manager.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/nested.ts)

## createLogicalClock() {#create-logical-clock}

创建从零毫秒开始的逻辑调度器。

- **导入** `@one-touch/manager`

- **类型**

  ```ts
  function createLogicalClock(): {
    clock: GestureClock
    advanceTo: (target?: number) => Generator<number, void, unknown>
    getPendingCount: () => number
    clear: () => void
  }
  ```

- **返回值**

  返回与管理器兼容的时钟和任务队列控制方法，用于同步测试或按节奏回放。

- **示例**

  ```ts
  import { createLogicalClock } from '@one-touch/manager'
  const timer = createLogicalClock()
  timer.clock.schedule(5, () => console.log(timer.clock.getTime()))
  Array.from(timer.advanceTo(10))
  ```

- **相关链接**

  [GestureClock](./manager.md#gesture-clock) · [包文档](../packages/manager.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/clock.ts)

## GestureManager {#gesture-manager}

描述带类型推导的手势管理器。

- **导入** `one-touch/manager`、`@one-touch/manager`

- **类型**

  ```ts
  type GestureManager<
    TPlugins extends readonly PluginRegistration[],
    TRaw = unknown,
  > = Omit<GestureInstance<TRaw>, 'enable' | 'disable'> & {
    observeNativeBehavior(
      listener: (
        blocked: NonNullable<PluginHooks<TRaw>['blockNative']>,
      ) => void,
    ): () => void
    updateOptions: (patch: OptionPatch<TPlugins>) => void
    disable(name?: TPlugins[number]['name']): void
    enable(name?: TPlugins[number]['name']): void
    readonly extensions: {
      readonly [
        K in keyof GestureExtensionMap as K extends TPlugins[number]['name']
          ? K
          : never
      ]: GestureExtensionMap[K]
    } & {
      readonly [
        P in TPlugins[number] as P['name'] extends keyof GestureExtensionMap
          ? never
          : ReturnType<P['setup']> extends {
                extension: unknown
              }
            ? P['name']
            : never
      ]: ReturnType<P['setup']>['extension']
    }
    once<K extends TPlugins[number]['events'][number]>(
      name: K,
      listener: (
        event: PluginEvents<TPlugins[number], TRaw>[NoInfer<K>],
      ) => void,
    ): () => void
    subscribe<K extends TPlugins[number]['events'][number]>(
      name: K,
      listener: (
        event: PluginEvents<TPlugins[number], TRaw>[NoInfer<K>],
      ) => void,
    ): () => void
  } & PluginInspection<TPlugins[number]>
  ```

- **详细信息**

  通过 `subscribe` 或 `once` 监听已注册事件，通过 `extensions` 访问插件实例能力。

- **输入控制**

  调用 `disable()` 会取消当前会话并清理待执行任务。禁用期间，插件无法调度新任务，包括通过 `updateOptions()` 重新安装插件时。`enable()` 从下一次按下开始接收输入，保留单独禁用的插件。传入已注册的插件名可单独控制该插件。

- **插件检查**

  调用 `observeNativeBehavior(listener)` 立即读取已启用插件的限制。任一插件声明 `true` 即保留对应操作。启停插件、暂停或恢复管理器、成功替换配置后会重新汇总。仅当限制变化时再次通知。调用返回的函数停止订阅，销毁管理器时自动清理。暂停管理器或替换配置时，即使清理旧状态失败，已生效的策略仍会通知其他订阅者。清理与通知均抛出异常时，调用方收到先发生的异常。

  使用 `getPlugins()` 按调度顺序查看插件，使用 `getDependencyGraph()` 检查直接依赖。`getPluginOptions(name)` 返回指定插件的默认值、工厂配置、管理器覆盖项和最终配置快照。

  字段可能缺失，读取前请检查是否为 `undefined`。快照仅复制数组和对象自身可枚举的数据字段，保留循环引用。函数、访问器、类型化数组和 `DataView` 的快照值为 `undefined`，插件仍收到原始配置。

- **示例**

  ```ts
  import { createManager, type GestureManager } from 'one-touch/manager'
  import { createPan, createTap } from 'one-touch/recognizers'

  const plugins = [createPan(), createTap()] as const
  const manager: GestureManager<typeof plugins> = createManager({ plugins })
  manager.disable('pan')
  manager.disable()
  manager.enable() // Tap only
  manager.enable('pan')
  manager.destroy()
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [GestureExtensionMap](./plugin-registry.md#gesture-extension-map) · [PluginEvents](./registrations.md#plugin-events) · [包文档](../packages/manager.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/types.ts)

## ManagerOptions {#manager-options}

配置管理器的插件、回调和组合规则。

- **导入** `one-touch/manager`、`@one-touch/manager`

- **类型**

  ```ts
  type ManagerOptions<
    TPlugins extends readonly PluginRegistration[],
    TRaw,
  > = CoreGestureOptions<TRaw> & {
    clock?: GestureClock
    trace?: (entry: GestureTrace) => void
    lifecycleNow?: () => number
    plugins: CheckedPlugins<TPlugins>
    rules?: readonly CompositionRule<NoInfer<TPlugins[number]['name']>>[]
    options?: NoInfer<OptionPatch<TPlugins>>
  } & NoInfer<PluginCallbacks<TPlugins[number], TRaw>> & {
      [
        K in Exclude<
          EventName,
          NoInfer<TPlugins[number]['events'][number]>
        > as CallbackName<K>
      ]?: never
    }
  ```

- **详细信息**

  可传入 `clock` 控制定时器，用 `trace` 观察处理顺序。`plugins` 中的事件名须唯一，生成的回调键须避开 `onInput` 和其他回调键。

  显式注册插件时，通过 `options[name]` 传入覆盖项。`plugins`、`rules`、回调、时钟和追踪配置保留在顶层。注册 `pan` 后，可直接传入配置补丁，例如 `updateOptions({ pan: { threshold: 8 } })`。配置表和插件配置键都只读取自有属性。初始配置表和更新补丁均须为非数组对象。初始化或替换前会拒绝未知键。通过 `options.tap.doubleTap` 配置双击条件。调用 `updateOptions({ tap: { doubleTap: { distance: 16 } } })` 时保留当前间隔。

- **生命周期计时**

  同时设置 `trace` 和 `lifecycleNow` 可记录插件各阶段的执行耗时。`lifecycleNow` 需要返回单调递增的毫秒时间，例如 `() => performance.now()`。手势计时仍由 `clock` 控制。参见 [createDebugger()](./debugging.md#create-debugger)。

- **示例**

  ```ts
  import type { ManagerOptions } from 'one-touch/manager'

  const config: ManagerOptions<readonly [], unknown> = { plugins: [] }
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [CoreGestureOptions](./core.md#core-gesture-options) · [GestureClock](./manager.md#gesture-clock) · [GestureTrace](./manager.md#gesture-trace) · [包文档](../packages/manager.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/types.ts)

## GestureClock {#gesture-clock}

描述供管理器使用的逻辑时钟。

- **导入** `one-touch/manager`、`@one-touch/manager`

- **类型**

  ```ts
  interface GestureClock {
    getTime: () => number
    schedule: (delayMs: number, run: () => void) => () => void
  }
  ```

- **详细信息**

  回放或测试时统一使用该时钟读取时间和调度任务。

- **成员**

  - `getTime` 读取当前毫秒时间。
  - `schedule` 延迟执行任务并返回取消函数。

- **示例**

  ```ts
  import type { GestureClock } from 'one-touch/manager'

  const now = (clock: GestureClock) => clock.getTime()
  ```

- **相关链接**

  [包文档](../packages/manager.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/types.ts)

## GestureTrace {#gesture-trace}

记录管理器的调度过程。

- **导入** `one-touch/manager`、`@one-touch/manager`

- **类型**

  ```ts
  type GestureTrace = {
    readonly timeStamp: number
  } & (
    | {
        readonly kind: typeof TRACE.input
        readonly type: InputType
        readonly contacts: number
        readonly isFirst: boolean
      }
    | {
        readonly kind: typeof TRACE.event
        readonly plugin: string
        readonly event: string
      }
    | {
        readonly kind: typeof TRACE.debug
        readonly plugin: string
        readonly label: string
        readonly value: PluginDebugValue
      }
    | {
        readonly kind: typeof TRACE.lifecycle
        readonly plugin: string
        readonly phase:
          | 'setup'
          | 'onStart'
          | 'onMove'
          | 'onEnd'
          | 'onCancel'
          | 'onFrame'
          | 'subscription'
          | 'timer'
          | 'reset'
          | 'destroy'
        readonly outcome: 'success' | 'error'
        readonly durationMs: number
      }
    | {
        readonly kind: typeof TRACE.failure
        readonly plugin: string
        readonly reason: string
      }
    | {
        readonly kind: typeof TRACE.reset | typeof TRACE.destroy
      }
  )
  ```

- **详细信息**

  按 `kind` 区分输入、事件、调试和清理记录，时间戳使用毫秒。

- **示例**

  ```ts
  import type { GestureTrace } from 'one-touch/manager'

  const eventName = (t: GestureTrace) =>
    t.kind === 'event' ? t.event : undefined
  ```

- **相关链接**

  [TRACE](./manager.md#trace) · [InputType](./core.md#input-type-union) · [PluginDebugValue](./plugin-context.md#plugin-debug-value) · [包文档](../packages/manager.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/types.ts)

## TRACE {#trace}

定义调度和清理期间发出的追踪记录类别。

- **导入** `@one-touch/manager`

- **类型**

  ```ts
  const TRACE: {
    readonly input: 'input'
    readonly lifecycle: 'lifecycle'
    readonly event: 'event'
    readonly debug: 'debug'
    readonly failure: 'failure'
    readonly reset: 'reset'
    readonly destroy: 'destroy'
  }
  ```

- **详细信息**

  根据对应常量筛选输入、事件、失败、重置和销毁记录。

- **示例**

  ```ts
  import { TRACE } from '@one-touch/manager'

  console.log(TRACE.event)
  ```

- **相关链接**

  [包文档](../packages/manager.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/constants.ts)
