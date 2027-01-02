# @one-touch/core

框架组件可通过 [绑定对象](bindings.md) 的 `gesture` 访问这些会话方法。替换元素会清空旧触点。

在[手势组合](../guide/composition.md)中用 `frame.isLast` 判断会话结束。部分抬指时仍有活动触点。互斥规则延迟发送事件时，从帧快照读取当时的坐标。

使用 `one-touch/core` 独立跟踪触点。将同一交互区域的各阶段事件传入同一个会话，统一坐标系和时钟。

从 `one-touch/core` 导入 `INPUT_TYPE`。四个阶段为 `start`、`move`、`end` 和 `cancel`。例如，`normalizeTouch(INPUT_TYPE.start, event, [])` 只接收当前区域新按下的触点。

## 导出

以下成员可从 `@one-touch/core` 或 `one-touch/core` 导入。

- **函数** [`createSession`](../api/core.md#create-session)、[`normalizeTouch`](../api/core.md#normalize-touch)
- **常量** [`INPUT_TYPE`](../api/core.md#input-type)
- **类型** [`CoreGestureOptions`](../api/core.md#core-gesture-options)、[`GestureFrame`](../api/core.md#gesture-frame)、[`GestureInput`](../api/core.md#gesture-input)、[`GestureInstance`](../api/core.md#gesture-instance)、[`InputType`](../api/core.md#input-type-union)、[`Point`](../api/math-geometry.md#point)、[`TouchEventLike`](../api/core.md#touch-event-like)、[`TouchPoint`](../api/core.md#touch-point)

只处理输入帧时，从 `one-touch/core` 导入 `createSession` 和 `CoreGestureOptions`。根入口的 `createGesture` 安装默认预设。需要选择识别器时，从 `one-touch/manager` 导入 `createManager`。

## API

为 `normalizeTouch` 传入第三个参数 `gesture.getState()?.points ?? []` 时，只保留本区域已跟踪的触点及本次 start 的新增触点。省略时复制全部活动触点。两个平台适配器均自动处理区域过滤。

- `normalizeTouch(type: InputType, event: TouchEventLike, previous?: readonly TouchPoint[])` 返回 `GestureInput`，将 identifier、clientX、clientY 和可选的 force 复制为 id、x、y 和 pressure。两个触点列表均接受类数组对象。
- `createSession<T>({ onInput })` 创建会话。`feed(input)` 返回传给回调的同一份 `GestureFrame<T>`，忽略输入时返回 undefined。`points` 传入全部活动触点，`changedPoints` 包含本次抬起的触点。
- `pointerCancel` 默认为 `'session'`，一个触点取消会结束整个会话。设置 `pointerCancel: 'contact'` 后，`cancel` 帧只保留 `points` 中仍在跟踪且未列入 `changedPoints` 的触点。局部取消时 `isLast` 为 `false`。仅含无关 ID 的取消会被忽略。没有剩余触点、`changedPoints` 为空或调用 `cancel()` 时，整个会话结束。
- `getState()` 读取活动帧。`cancel()` 发送取消帧，`reset()` 静默清空。`disable()` 取消并暂停输入，`enable()` 恢复输入，`destroy()` 永久停止会话。

## 示例

最后一帧没有活动触点，中心取自刚抬起的触点。会话持续 80 ms。

```ts
import { createSession, normalizeTouch } from 'one-touch/core'

const session = createSession({
  onInput(frame) {
    if (frame.isLast) console.log(frame.center, frame.duration)
  },
})
const point = { identifier: 7, clientX: 4, clientY: 8 }
session.feed(
  normalizeTouch('start', {
    timeStamp: 0,
    touches: [point],
    changedTouches: [point],
  }),
)
session.feed(
  normalizeTouch('end', {
    timeStamp: 80,
    touches: [],
    changedTouches: [point],
  }),
)
session.destroy()
```

把 `recorder.onInput` 传给核心会话，按触点到达顺序保存有效帧。回放时重新计算中心和持续时间。 详见[录制、回放与调试](devtools.md)。

## 输入坐标转换

会话会冻结已接收的帧、中心点、两个触点列表、各触点及其笔数据。修改前请先复制所需数据。原始输入和 `rawEvent` 仍由调用方管理。

`mapPoint` 对两个列表中的每一项分别调用一次。同一 ID 在两个列表中的坐标可以不同。手动取消时复用已映射的坐标。

在 `CoreGestureOptions` 中设置可选的 `mapPoint: (point: Point) => Point`，在计算中心之前转换 `points` 和 `changedPoints`。默认沿用输入坐标。返回非有限坐标会抛出 `RangeError`。会话保留标识、压力和 `rawEvent`。`cancel()` 复用已转换的触点。

[平台兼容矩阵](../develop/compatibility.md)

## 接入与升级

使用 `import type { CoreGestureOptions } from 'one-touch/core'` 声明会话配置。

[发布检查与兼容性](../develop/release.md)

## 触控笔数据

在 `onInput` 中读取 `TouchPoint.pressure` 和可选的 `TouchPoint.pen`。触控笔的 `tiltX`、`tiltY`、`twist` 以度为单位，`tangentialPressure` 范围为 −1 到 1。DOM 适配器将缺失的笔轴读数设为 0。坐标映射、录制与回放保留这些字段。

嵌套拖动移交时，合成起始帧携带 `GestureInput.isHandoff === true`。通过起始 `GestureFrame` 读取该字段。真实按下时省略。录制和回放保留该标记。

## 输入校验与恢复

`points` 和 `changedPoints` 的 x、y 必须是有限数，最后抬起的触点也适用。直接调用 `feed` 时，非有限坐标或时间戳会在调用 `mapPoint` 前抛出 `RangeError`。映射结果也必须是有限坐标。两个列表可包含同一 ID，活动列表内的 ID 须唯一。基础会话在校验失败时保留上一有效帧，`onInput` 抛错时已接收当前帧。可沿用现有触点继续输入，或调用 `reset()` 清空会话。

`normalizeTouch` 要求时间戳、坐标、ID 和提供的压力值均为有限数。每个列表的长度须为非负安全整数，列表内的 ID 须唯一。事件、列表或触点缺失也会导致校验失败。无效的 `start` 和 `move` 会生成空输入，会话忽略该输入并保留上一帧。无效的 `end` 和 `cancel` 会生成空取消帧，沿用上一中心，管理器清理待确认的识别任务。`rawEvent` 保留宿主事件。插件或回调抛错时，管理器清理会话并重新抛出原异常。
