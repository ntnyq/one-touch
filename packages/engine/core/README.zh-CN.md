<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

# @one-touch/core

[English](README.md) · 简体中文 · [文档](https://one-touch.ntnyq.dev/zh/) · [API 与示例](https://one-touch.ntnyq.dev/zh/packages/core)

按加入顺序跟踪触点，独立于手势识别器。每次变化后传入完整的活动触点快照。

运行 `pnpm add @one-touch/core` 安装。

从 `@one-touch/core` 导入 `INPUT_TYPE`。四个阶段为 `start`、`move`、`end` 和 `cancel`。例如，`normalizeTouch(INPUT_TYPE.start, event, [])` 只接收当前区域新按下的触点。

## 导出

以下成员可从 `@one-touch/core` 或 `one-touch/core` 导入。

- **函数** `createGesture`、`normalizeTouch`
- **常量** `INPUT_TYPE`
- **类型** `CoreGestureOptions`、`GestureFrame`、`GestureInput`、`GestureInstance`、`GestureOptions`、`InputType`、`Point`、`TouchEventLike`、`TouchPoint`

此处的 `GestureOptions` 是 `CoreGestureOptions` 的别名。`createGesture()` 返回 `GestureInstance` 会话。需要内置手势回调时使用 `one-touch` 根入口。

## 示例

```ts
import { createGesture } from '@one-touch/core'

const session = createGesture({ onInput: frame => console.log(frame.center) })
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

基础会话可用 `import type { GestureOptions } from 'one-touch/core'` 声明配置。根入口的同名类型还包含手势回调。

[发布检查与兼容性](https://one-touch.ntnyq.dev/zh/develop/release)

## 触控笔数据

在 `onInput` 中读取 `TouchPoint.pressure` 和可选的 `TouchPoint.pen`。触控笔的 `tiltX`、`tiltY`、`twist` 以度为单位，`tangentialPressure` 范围为 −1 到 1。DOM 适配器将缺失的笔轴读数设为 0。坐标映射、录制与回放保留这些字段。

嵌套拖动移交时，合成起始帧携带 `GestureInput.isHandoff === true`。通过起始 `GestureFrame` 读取该字段。真实按下时省略。录制和回放保留该标记。
