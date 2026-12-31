<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

# @one-touch/core

[English](README.md) · 简体中文 · [文档](https://one-touch.ntnyq.dev/zh/) · [API 与示例](https://one-touch.ntnyq.dev/zh/packages/core)

按加入顺序跟踪触点，独立于手势识别器。每次变化后传入完整的活动触点快照。

运行 `pnpm add @one-touch/core` 安装。

从 `@one-touch/core` 导入 `INPUT_TYPE`。四个阶段为 `start`、`move`、`end` 和 `cancel`。例如，`normalizeTouch(INPUT_TYPE.start, event, [])` 只接收当前区域新按下的触点。

## 导出

以下成员可从 `@one-touch/core` 或 `one-touch/core` 导入。

- **函数** `createGesture`、`createSession`、`normalizeTouch`
- **常量** `INPUT_TYPE`
- **类型** `CoreGestureOptions`、`GestureFrame`、`GestureInput`、`GestureInstance`、`GestureOptions`、`InputType`、`Point`、`TouchEventLike`、`TouchPoint`

只处理输入帧时，从 `one-touch/core` 导入 `createSession` 和 `CoreGestureOptions`。核心入口保留 `createGesture` 和 `GestureOptions` 兼容别名。根入口的 `createGesture` 安装默认预设。需要选择识别器时，从 `one-touch/manager` 导入 `createManager`。

## 示例

```ts
import { createSession } from '@one-touch/core'

const session = createSession({ onInput: frame => console.log(frame.center) })
const point = { id: 1, x: 20, y: 40 }
session.feed({
  type: 'start',
  timeStamp: 0,
  points: [point],
  changedPoints: [point],
})
session.cancel()
session.destroy()
```

把 `recorder.onInput` 传给核心会话，按触点到达顺序保存有效帧。回放时重新计算中心和持续时间。 详见[录制、回放与调试](https://one-touch.ntnyq.dev/zh/packages/devtools)。

## 输入坐标转换

设置 `CoreGestureOptions.mapPoint?: (point: Point) => Point`，在计算中心之前转换 `points` 和 `changedPoints`。默认沿用输入坐标。返回非有限坐标会抛出 `RangeError`。会话保留标识、压力和 `rawEvent`。`cancel()` 复用已转换的触点快照。

[平台兼容矩阵](https://one-touch.ntnyq.dev/zh/develop/compatibility)

## 接入与升级

使用 `import type { CoreGestureOptions } from 'one-touch/core'` 声明会话配置。

[发布检查与兼容性](https://one-touch.ntnyq.dev/zh/develop/release)

## 触控笔数据

在 `onInput` 中读取 `TouchPoint.pressure` 和可选的 `TouchPoint.pen`。触控笔的 `tiltX`、`tiltY`、`twist` 以度为单位，`tangentialPressure` 范围为 −1 到 1。DOM 适配器将缺失的笔轴读数设为 0。坐标映射、录制与回放保留这些字段。

嵌套拖动移交时，合成起始帧携带 `GestureInput.isHandoff === true`。通过起始 `GestureFrame` 读取该字段。真实按下时省略。录制和回放保留该标记。

## 输入校验与恢复

`points` 和 `changedPoints` 的 x、y 必须是有限数，最后抬起的触点也适用。直接调用 `feed` 时，非有限坐标或时间戳会在调用 `mapPoint` 前抛出 `RangeError`。映射结果也必须是有限坐标。两个列表可包含同一 ID，活动列表内的 ID 须唯一。基础会话在校验失败时保留上一有效帧，`onInput` 抛错时已接收当前帧。可沿用现有触点继续输入，或调用 `reset()` 清空会话。

宿主抬起或取消时，若坐标或时间戳为非有限数，或活动 ID 重复，`normalizeTouch` 返回触点列表为空的取消帧。任何阶段缺失列表或触点，或列表长度不是非负安全整数时，都会触发取消。会话沿用上一中心，管理器清理待确认的识别任务，`rawEvent` 保留宿主事件。插件或回调抛错时，管理器清理会话并重新抛出原异常。
