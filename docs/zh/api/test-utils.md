---
outline: 2
pageClass: api-detail
---

# 测试驱动器 {#overview}

## createGestureDriver() {#create-gesture-driver}

创建独立的手势会话和同步输入驱动器。

- **导入** `@one-touch/test-utils`

- **类型**

  ```ts
  function createGestureDriver<G extends GestureInstance>(
    create: (clock: TestClock) => G,
  ): SyncDriver & {
    gesture: G
  }
  ```

- **参数**

  - `create` 接收测试时钟并创建会话的工厂函数。

- **详细信息**

  使用同一驱动器连续发送按下、移动和抬起操作，检查回调结果。

- **示例**

  ```ts
  import { createGestureDriver } from '@one-touch/test-utils'
  import { createGesture } from 'one-touch'
  const driver = createGestureDriver(clock =>
    createGesture({ clock, onTap: console.log }),
  )
  driver.tap()
  driver.destroy()
  ```

- **相关链接**

  [TestClock](./test-utils.md#test-clock) · [包文档](../packages/test-utils.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/test-utils/src/driver.ts)

## createInput() {#create-input}

构造独立的输入快照。

- **导入** `@one-touch/test-utils`

- **类型**

  ```ts
  function createInput<TRaw = unknown>(
    type: InputType,
    options?: Partial<Omit<GestureInput<TRaw>, 'type'>>,
  ): GestureInput<TRaw>
  ```

- **参数**

  - `type` 输入阶段。
  - `options` 触点、时间戳和原始事件。

- **详细信息**

  默认时间戳为零，变化触点默认为活动触点。函数复制触点并保留原始事件引用，会话转换规则由接收方校验。

- **示例**

  ```ts
  import { createInput } from '@one-touch/test-utils'
  createInput('start', { points: [{ id: 1, x: 0, y: 0 }] }).timeStamp // 0
  ```

- **相关链接**

  [InputType](./core.md#input-type-union) · [GestureInput](./core.md#gesture-input) · [包文档](../packages/test-utils.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/test-utils/src/input.ts)

## createPluginTester() {#create-plugin-tester}

安装插件并记录声明的事件和调试轨迹。

- **导入** `@one-touch/test-utils`

- **类型**

  ```ts
  function createPluginTester<
    const TPlugins extends readonly PluginRegistration[],
  >(
    plugins: CheckedPlugins<TPlugins>,
    options?: PluginSettings<NoInfer<TPlugins>>,
  ): PluginTester<TPlugins>
  function createPluginTester<const P extends PluginRegistration>(
    plugin: P
      & (readonly [P] extends CheckedPlugins<readonly [P]> ? unknown : never),
    options?: PluginSettings<NoInfer<readonly [P]>>,
  ): PluginTester<readonly [P]>
  function createPluginTester<
    const TPlugins extends readonly PluginRegistration[],
  >(config: TesterConfig<TPlugins>): PluginTester<TPlugins>

  interface TesterConfig<TPlugins extends readonly PluginRegistration[]> {
    readonly plugins: CheckedPlugins<TPlugins>
    readonly options?: PluginSettings<NoInfer<TPlugins>>
    readonly rules?: readonly CompositionRule<
      NoInfer<TPlugins[number]['name']>
    >[]
    readonly recordEvents?: readonly NoInfer<
      TPlugins[number]['events'][number]
    >[]
  }
  ```

- **参数**

  - `plugin` 或 `plugins` 快捷调用接受单个描述对象或有序元组。可选的第二个参数只接受以插件名为键的插件配置。两种快捷调用都记录全部事件。
  - `config.plugins` 对象式调用必须传入有序数组，单个插件也放入数组。所有调用形式都检查依赖、事件名和生成的回调名，包括保留的 `onInput`。
  - `config.options` 按插件名设置初始配置。测试 `tap` 时可配置 `tap.doubleTap`。
  - `config.rules` 已注册识别器的组合规则。
  - `config.recordEvents` 只读事件名列表，限已注册插件声明的事件。省略时记录全部事件，传入 `[]` 关闭自动订阅。重复名称只订阅一次，未知名称在初始化前报错。

  数组优先按插件元组处理。对象式调用只接受一个参数，额外的 `setup` 字段不影响识别。同时具有描述符字段（`protocol`、字符串 `name` 和函数 `setup`）与 `plugins` 的对象会在安装前报错。两种快捷调用最多接受两个参数。

  三种调用形式都只读取配置对象自身持有的已注册插件配置。对象形式会忽略继承的 `options`、`rules` 和 `recordEvents`。混入变量的 `onLongPress`、`onInput`、`mapPoint` 等字段会被忽略。测试驱动提供逻辑时钟并收集追踪记录。名为 `rules` 的插件可通过快捷调用第二个参数中的 `rules` 或对象形式的 `options.rules` 配置。组合规则只通过对象形式的顶层 `rules` 设置。

- **详细信息**

  用 `press(point)` 发送 `start` 输入帧，用 `release(id)` 发送 `end` 输入帧。两个方法默认使用触点 ID `1`，也可分别传入触点数组和 ID 数组，在同一帧内更新多个触点。

  使用逻辑时钟验证延迟事件，通过返回的驱动器检查事件载荷和实例扩展。存在必需依赖时按安装顺序传入插件元组。

- **示例**

  ```ts
  import { createPluginTester } from '@one-touch/test-utils'
  import { createRaceRule } from 'one-touch/manager'
  import { createLongPress, createPan } from 'one-touch/recognizers'

  const tester = createPluginTester({
    plugins: [createPan(), createLongPress()],
    options: { pan: { threshold: 8 }, longPress: { delay: 300 } },
    rules: [createRaceRule('pan', 'longPress')],
    recordEvents: ['longPress'],
  })
  tester.press({ x: 5, y: 10 })
  tester.advance(300)
  tester.release()
  tester.assertEvents(['longPress'])
  tester.destroy()
  ```

- **相关链接**

  [按需订阅](../packages/test-utils.md#record-events) · [PluginRegistration](./registrations.md#plugin-registration) · [CheckedPlugins](./registrations.md#checked-plugins) · [包文档](../packages/test-utils.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/test-utils/src/plugin.ts)

## createTestClock() {#create-test-clock}

创建从零开始的同步测试时钟。

- **导入** `@one-touch/test-utils`

- **类型**

  ```ts
  function createTestClock(): TestClock
  ```

- **详细信息**

  推进虚拟时间即可触发到期任务，宿主定时器保持原状。

- **示例**

  ```ts
  import { createTestClock } from '@one-touch/test-utils'
  const clock = createTestClock()
  clock.advance(50)
  clock.getTime() // 50
  ```

- **相关链接**

  [TestClock](./test-utils.md#test-clock) · [包文档](../packages/test-utils.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/test-utils/src/clock.ts)

## TestClock {#test-clock}

测试使用的逻辑时钟。

- **导入** `@one-touch/test-utils`

- **类型**

  ```ts
  interface TestClock extends GestureClock {
    advance(ms: number): void
    getPendingCount(): number
    clear(): void
  }
  ```

- **详细信息**

  用 `advance` 推进毫秒数，用 `getPendingCount` 检查待执行任务，结束时可用 `clear` 清空队列。

- **成员**

  - `advance` 推进指定的毫秒数。
  - `getPendingCount` 读取待执行任务数。
  - `clear` 清除待执行任务。

- **示例**

  ```ts
  import type { TestClock } from '@one-touch/test-utils'

  function flush(clock: TestClock) {
    clock.advance(300)
    return clock.getPendingCount()
  }
  ```

- **相关链接**

  [GestureClock](./manager.md#gesture-clock) · [包文档](../packages/test-utils.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/test-utils/src/types.ts)

## DriverPoint {#driver-point}

描述合成输入中的单个触点。

- **导入** `@one-touch/test-utils`

- **类型**

  ```ts
  type DriverPoint = Partial<TouchPoint>
  ```

- **详细信息**

  省略标识符时使用 1，省略坐标时使用 0。

- **示例**

  ```ts
  import type { DriverPoint } from '@one-touch/test-utils'

  const start: DriverPoint = { x: 10, y: 20 }
  ```

- **相关链接**

  [TouchPoint](./core.md#touch-point) · [包文档](../packages/test-utils.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/test-utils/src/types.ts)

## DragOptions {#drag-options}

配置单指直线拖动。

- **导入** `@one-touch/test-utils`

- **类型**

  ```ts
  interface DragOptions {
    from: Point
    to: Point
    id?: number
    duration?: number
    steps?: number
  }
  ```

- **详细信息**

  通过起点、终点、持续时间和步数控制移动采样。

- **成员**

  - `from` 起点。
  - `to` 终点。
  - `id` 触点标识符。
  - `duration` 拖动时长，单位为毫秒。
  - `steps` 移动采样次数。

- **示例**

  ```ts
  import type { DragOptions } from '@one-touch/test-utils'

  const drag: DragOptions = {
    from: { x: 0, y: 0 },
    to: { x: 80, y: 0 },
    steps: 8,
  }
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [包文档](../packages/test-utils.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/test-utils/src/types.ts)

## TapOptions {#tap-options}

配置一次按下和抬起。

- **导入** `@one-touch/test-utils`

- **类型**

  ```ts
  interface TapOptions extends DriverPoint {
    duration?: number
  }
  ```

- **详细信息**

  通过 `duration` 控制两次输入之间的毫秒数。

- **成员**

  - `duration` 按下到抬起的间隔，单位为毫秒。

- **示例**

  ```ts
  import type { TapOptions } from '@one-touch/test-utils'

  const tap: TapOptions = { x: 20, y: 10, duration: 80 }
  ```

- **相关链接**

  [DriverPoint](./test-utils.md#driver-point) · [包文档](../packages/test-utils.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/test-utils/src/types.ts)
