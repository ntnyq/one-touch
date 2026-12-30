# @one-touch/manager

[English](README.md) · 简体中文 · [文档](https://one-touch.ntnyq.dev/zh/packages/manager)

```sh
pnpm add @one-touch/manager @one-touch/recognizers
```

使用 [Vue](https://one-touch.ntnyq.dev/zh/packages/vue) 或 [React](https://one-touch.ntnyq.dev/zh/packages/react) 时，直接向 `useGesture` 传入 `rules`。规则内容相同的组件更新会保留当前竞争结果。

## 导出

以下成员可从 `@one-touch/manager` 或 `one-touch/manager` 导入。

- **函数** `createManager`、`createNestedGesture`、`createExclusiveRule`、`createRaceRule`、`createSequenceRule`、`createSimultaneousRule`
- **类型** `GestureClock`、`GestureTrace`、`CompositionRule`、`GestureManager`、`ManagerOptions`

以下成员仅由 `@one-touch/manager` 导出。

- **函数** `createLogicalClock`
- **类型** `PluginRegistration`
- **常量** `TRACE`

`ManagerOptions` 描述配置，`GestureManager` 描述返回值。每条 `CompositionRule` 至少包含两个识别器。编写泛型适配器时，可用 `PluginRegistration` 约束插件类型。

## 示例

从 `@one-touch/manager` 导入 `createManager`。每个交互区域创建一个实例。下面的配置允许双指缩放和旋转同时生效，拖动和长按由最先激活的识别器处理。

```ts
import {
  createManager,
  createRaceRule,
  createSimultaneousRule,
} from '@one-touch/manager'
import {
  createLongPress,
  createPan,
  createPinch,
  createRotate,
} from '@one-touch/recognizers'

const manager = createManager({
  plugins: [createPinch(), createRotate(), createPan(), createLongPress()],
  rules: [
    createSimultaneousRule('pinch', 'rotate'),
    createRaceRule('pan', 'longPress'),
  ],
})
const unsubscribe = manager.subscribe('pinch', event =>
  console.log(event.scale),
)
```

## 配置与生命周期

- `plugins` 决定可订阅的事件、回调、配置和 `extensions`。同一份插件列表可以传给多个管理器。
- `rules` 接收互不重叠的[组合规则](https://one-touch.ntnyq.dev/zh/guide/composition)。参数使用插件名，每个规则独立决定结果。
- 按插件名在顶层配置手势。例如 `createManager({ plugins: [createPan()], pan: { threshold: 12 } })`。顶层配置整体替换工厂配置。可以同时使用初始化回调和 `subscribe()` 订阅。调用 `unsubscribe()` 取消上例的缩放订阅。
- `onInput` 在当前帧的识别器处理完成后执行。输入与生命周期方法见[核心会话](https://one-touch.ntnyq.dev/zh/packages/core)，异常和资源清理见[扩展协议](https://one-touch.ntnyq.dev/zh/develop/plugin-protocol)。

通过回放传入的 `clock` 控制插件定时器。可选的 `trace` 回调接收输入、事件、失败、重置与销毁记录。 详见[录制、回放与调试](https://one-touch.ntnyq.dev/zh/packages/devtools)。

## 双击拖动优先

`createExclusiveRule('doubleTapPan', 'pan')` 让第二次按下后的拖动优先用于缩放。首次点击记录保留到下一次按下。普通拖动事件在高优先级识别器失败后分派。

## 分派前的坐标转换

`createManager({ plugins, mapPoint })` 在分派前对坐标做一次转换。插件和 `onInput` 收到同一帧。管理器保留 `mapPoint` 字段用于坐标转换。转换异常时，管理器清理会话和定时器，再抛出原异常。

## 接入与升级

将插件列表提取为变量时，使用 `const plugins = [createPan(), createPinch()] as const` 保留元组类型，使 `manager.subscribe` 可推导已注册事件。

[发布检查与兼容性](https://one-touch.ntnyq.dev/zh/develop/release)

## 运行时控制

`createManager` 和根入口 `createGesture` 返回的管理器支持 `disable('pan')` 和 `enable('pan')`。参数为已注册的插件名，例如 `tap` 同时控制三种点击事件。改变启用状态会取消整个当前会话，清理所有待执行任务，并从下次按下生效。重复设置相同的插件状态会保留会话。`pause()` 和 `resume()` 分别等同于无参数的 `disable()` 和 `enable()`，保留单独禁用的插件。

`gesture.updateOptions({ pan: { threshold: 12 } })` 按已注册的识别器名称更新配置。普通对象按字段浅合并，例如原有的 `pan.axis` 会保留。注册 `tap` 后可用 `doubleTap` 更新双击条件。插件列表、组合规则、回调、时钟和坐标映射在创建时指定。通过 `subscribe()` 增减订阅。

字段值变化时，管理器取消当前会话，清除待确认的单击、长按等任务，下次按下时使用新配置。空更新和相同值保留会话。订阅、暂停状态和单独禁用的插件保持不变。管理器重新执行所有插件的 `setup`，更新后请从 `gesture.extensions` 重新读取扩展。

未知配置名会抛出异常。若新插件初始化失败，原配置和当前会话仍可使用。销毁后调用 `updateOptions()` 无效。

## 逻辑时钟

仅 `@one-touch/manager` 导出 `createLogicalClock`。用 `clock.getTime()` 读取从 0 开始的毫秒数，`getPendingCount()` 和 `clear()` 用于查询和清空任务。遍历 `advanceTo(target)` 至结束可推进到绝对毫秒时间，每次迭代返回下个截止时间前的等待毫秒数。省略目标时执行至队列为空。单次最多执行 10000 个任务。

## 管理器优先级与订阅

对 `createNestedGesture(candidates, native?, options?)` 的返回值绑定一次输入。按优先级从高到低传入独立的 { gesture, accepts? }。首次按下和每次移动时，accepts(frame, delta) 返回 false 会把本次会话移交给下一项。到达边界时原管理器收到取消，新管理器从上一帧坐标开始接收当前移动。移交时应保留已提交的位移。native(frame, delta) 返回 true 会将本次会话后续输入交给宿主。按下前设置 touch-action，例如用 pan-y 保留页面纵向滚动。销毁路由实例会重置各管理器，调用方仍需分别销毁管理器。

`gesture.once(name, listener)` 只接受已注册的事件名，返回取消订阅函数。监听器在调用前移除，抛错后也不会重复执行。

在 `createNestedGesture` 中，`accepts(frame, delta)` 可返回布尔值或本帧能消费的有符号位移。每个分量必须位于 0 和对应输入分量之间。若水平位置为 40 px，上限为 50 px，向右移动 30 px 时返回 `{ x: 10, y: 0 }`。子管理器收到边界移动和取消，父管理器从边界开始，同帧收到剩余 20 px。需要即时响应时将双方的 `pan.threshold` 设为 0。移交后保留已提交的位置，默认在下一次按下时重新选择优先级。调用 `cancel()` 会清除所有候选管理器的待执行任务。

调用 `createNestedGesture(candidates, native, { reselectOnDirectionChange: true })` 后，反向移动或主轴变化时重新检查高优先级候选项。省略原生滚动判断时，第二个参数传 `undefined`。默认单向移交。若高优先级候选项都拒绝，父管理器继续处理。宿主接管后保持至松手。移交起始帧带 `isHandoff` 标记，避免误触点击和长按。重置会依次清理所有候选管理器，再抛出首个清理异常。

移交时，路由在边界生成起始帧。自定义边缘识别器应在首帧检查 `isHandoff === true`，调用 `fail()` 退出竞争。内置边缘滑动要求手指实际按在边缘。若 `native`、`accepts` 或同步回调抛错，路由会清理所有候选管理器及待执行定时任务，再抛出原始异常。下一次按下可重新开始。取消和禁用时，当前管理器接收取消帧，其余候选管理器各重置一次。销毁路由时静默重置各候选管理器。
