# @one-touch/core

框架组件可通过 [绑定对象](bindings.md) 的 `gesture` 访问这些会话方法。替换元素会清空旧触点。

在[手势组合](../guide/composition.md)中用 `frame.isLast` 判断会话结束。部分抬指时仍有活动触点。互斥规则延迟发送事件时，从帧快照读取当时的坐标。

使用 `one-touch/core` 独立跟踪触点。将同一交互区域的各阶段事件传入同一个会话，统一坐标系和时钟。

从 `one-touch/core` 导入 `INPUT_TYPE`。四个阶段为 `start`、`move`、`end` 和 `cancel`。例如，`normalizeTouch(INPUT_TYPE.start, event, [])` 只接收当前区域新按下的触点。

## 导出

以下成员可从 `@one-touch/core` 或 `one-touch/core` 导入。

- **函数** `createGesture`、`normalizeTouch`
- **常量** `INPUT_TYPE`
- **类型** `CoreGestureOptions`、`GestureFrame`、`GestureInput`、`GestureInstance`、`GestureOptions`、`InputType`、`Point`、`TouchEventLike`、`TouchPoint`

此处的 `GestureOptions` 是 `CoreGestureOptions` 的别名。`createGesture()` 返回 `GestureInstance` 会话。需要内置手势回调时使用 `one-touch` 根入口。

## API

为 `normalizeTouch` 传入第三个参数 `gesture.getState()?.points ?? []` 时，只保留本区域已跟踪的触点及本次 start 的新增触点。省略时复制全部活动触点。两个平台适配器均自动处理区域过滤。

- `normalizeTouch(type: InputType, event: TouchEventLike, previous?: readonly TouchPoint[])` 返回 `GestureInput`，将 identifier、clientX、clientY 和可选的 force 复制为 id、x、y 和 pressure。两个触点列表均接受类数组对象。
- `createGesture<T>({ onInput })` 创建会话。`feed(input)` 返回传给回调的同一份 `GestureFrame<T>`，忽略输入时返回 undefined。`points` 传入全部活动触点，`changedPoints` 包含本次抬起的触点。
- `getState()` 读取活动帧。`cancel()` 发送取消帧，`reset()` 静默清空。`disable()` 取消并暂停输入，`enable()` 恢复输入，`destroy()` 永久停止会话。

## 示例

最后一帧没有活动触点，中心取自刚抬起的触点。会话持续 80 ms。

```ts
import { createGesture, normalizeTouch } from 'one-touch/core'

const session = createGesture({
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

在 `CoreGestureOptions` 中设置可选的 `mapPoint: (point: Point) => Point`，在计算中心之前转换 `points` 和 `changedPoints`。默认沿用输入坐标。返回非有限坐标会抛出 `RangeError`。会话保留标识、压力和 `rawEvent`。`cancel()` 复用已转换的触点。

[平台兼容矩阵](../develop/compatibility.md)

## 接入与升级

基础会话可用 `import type { GestureOptions } from 'one-touch/core'` 声明配置。根入口的同名类型还包含手势回调。

[发布检查与兼容性](../develop/release.md)

## 触控笔数据

在 `onInput` 中读取 `TouchPoint.pressure` 和可选的 `TouchPoint.pen`。触控笔的 `tiltX`、`tiltY`、`twist` 以度为单位，`tangentialPressure` 范围为 −1 到 1。DOM 适配器将缺失的笔轴读数设为 0。坐标映射、录制与回放保留这些字段。

嵌套拖动移交时，合成起始帧携带 `GestureInput.isHandoff === true`。通过起始 `GestureFrame` 读取该字段。真实按下时省略。录制和回放保留该标记。
