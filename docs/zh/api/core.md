---
outline: 2
pageClass: api-detail
---

# 输入与会话 {#overview}

## createSession() {#create-session}

创建独立的核心会话。

- **导入** `one-touch/core`、`@one-touch/core`

- **类型**

  ```ts
  function createSession<TRaw = unknown>(
    options?: CoreGestureOptions<TRaw>,
  ): {
    feed: (input: GestureInput<TRaw>) => GestureFrame<TRaw> | undefined
    cancel: () => void
    getState: () => GestureFrame<TRaw> | undefined
    reset(): void
    disable(): void
    enable(): void
    destroy(): void
  }
  ```

- **参数**

  - `options` 坐标映射和输入帧回调。

- **详细信息**

  通过 `onInput` 接收规范化的帧。需要内置识别器时使用 [根入口的 createGesture()](./basic.md#create-gesture)。

- **示例**

  ```ts
  import { createSession, INPUT_TYPE } from 'one-touch/core'
  const gesture = createSession({ onInput: frame => console.log(frame.center) })
  const point = { id: 0, x: 10, y: 20 }
  gesture.feed({
    type: INPUT_TYPE.start,
    timeStamp: 0,
    points: [point],
    changedPoints: [point],
  })
  gesture.destroy()
  ```

- **相关链接**

  [CoreGestureOptions](./core.md#core-gesture-options) · [GestureInput](./core.md#gesture-input) · [GestureFrame](./core.md#gesture-frame) · [包文档](../packages/core.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/core/src/core.ts)

## normalizeTouch() {#normalize-touch}

将平台触摸事件转换为视口坐标下的输入快照。

- **导入** `one-touch`、`one-touch/core`、`@one-touch/core`

- **类型**

  ```ts
  function normalizeTouch<TRaw extends TouchEventLike>(
    type: InputType,
    event: TRaw,
    previous?: readonly TouchPoint[],
  ): GestureInput<TRaw>
  ```

- **参数**

  - `type` 输入阶段。
  - `event` 当前交互区域的触摸事件。
  - `previous` 上次跟踪的活动触点。

- **详细信息**

  传入上次跟踪的触点可过滤其他区域的输入，空闲时传入空数组。结果保留原始事件。

- **示例**

  ```ts
  import { INPUT_TYPE, normalizeTouch } from 'one-touch'
  const point = { identifier: 1, clientX: 5, clientY: 10 }
  const input = normalizeTouch(INPUT_TYPE.start, {
    timeStamp: 0,
    touches: [point],
    changedTouches: [point],
  })
  console.log(input.points[0]?.x) // 5
  ```

- **相关链接**

  [TouchEventLike](./core.md#touch-event-like) · [InputType](./core.md#input-type-union) · [TouchPoint](./core.md#touch-point) · [GestureInput](./core.md#gesture-input) · [包文档](../packages/core.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/core/src/input/touch.ts)

## INPUT_TYPE {#input-type}

定义触点输入的四个阶段。

- **导入** `one-touch`、`one-touch/core`、`@one-touch/core`

- **类型**

  ```ts
  const INPUT_TYPE = {
    start: 'start',
    move: 'move',
    end: 'end',
    cancel: 'cancel',
  } as const

  type InputType = (typeof INPUT_TYPE)[keyof typeof INPUT_TYPE]
  ```

- **详细信息**

  `start` 表示触点加入，`move` 表示触点移动，`end` 表示一个或多个触点抬起，`cancel` 默认表示会话中断。

  多指操作中，`end` 或按触点处理的 `cancel` 都可能留下活动触点。判断整个会话是否结束时，读取 `frame.isLast`。

- **示例**

  ```ts
  import { createGesture, INPUT_TYPE } from 'one-touch'

  const gesture = createGesture({
    onInput(frame) {
      if (frame.type === INPUT_TYPE.end && frame.isLast) {
        console.log(frame.duration)
      }
    },
  })
  ```

- **相关链接**

  [GestureFrame](#gesture-frame) · [createGesture()](./basic.md#create-gesture) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/core/src/constants.ts)

## GestureFrame {#gesture-frame}

描述一次输入处理后的触点状态、中心位置和会话时长。

- **导入** `one-touch`、`one-touch/core`、`@one-touch/core`

- **类型**

  ```ts
  interface GestureFrame<TRaw = unknown> extends GestureInput<TRaw> {
    readonly duration: number
    readonly center: Point
    readonly isFirst: boolean
    readonly isLast: boolean
  }
  ```

- **字段**

  | 字段       | 说明                                                               |
  | ---------- | ------------------------------------------------------------------ |
  | `duration` | 从第一个触点按下开始经过的毫秒数                                   |
  | `center`   | 当前触点的平均位置。无活动触点时依次使用抬起触点的中心、上一次中心 |
  | `isFirst`  | 当前帧是否开始新会话                                               |
  | `isLast`   | 所有触点是否已抬起，或会话是否已取消                               |

- **详细信息**

  从 `GestureInput` 继承输入阶段、时间戳和触点数据。`points` 按加入顺序保留活动触点，`changedPoints` 包含本次发生变化的触点，包括刚抬起的手指。`TRaw` 指定可选的 `rawEvent` 类型。

- **示例**

  ```ts
  import type { GestureFrame } from 'one-touch'

  function readCenter(frame: GestureFrame) {
    const { x, y } = frame.center
    return [x, y, frame.duration] as const
  }
  ```

- **相关链接**

  [INPUT_TYPE](#input-type) · [createGesture()](./basic.md#create-gesture) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/core/src/types.ts)

## GestureInput {#gesture-input}

描述一次触点变化。

- **导入** `one-touch`、`one-touch/core`、`@one-touch/core`

- **类型**

  ```ts
  interface GestureInput<TRaw = unknown> {
    readonly type: InputType
    readonly isHandoff?: boolean
    readonly timeStamp: number
    readonly points: readonly TouchPoint[]
    readonly changedPoints: readonly TouchPoint[]
    readonly rawEvent?: TRaw
  }
  ```

- **详细信息**

  `points` 保存变化后仍在屏幕上的触点，`changedPoints` 包含刚抬起的触点。时间戳使用同一时钟的毫秒数。

- **成员**

  - `type` 输入阶段。
  - `isHandoff` 是否为其他管理器移交的合成起始帧。
  - `timeStamp` 共享时钟的毫秒时间戳。
  - `points` 本次变化后的活动触点。
  - `changedPoints` 本次变化的触点，包括刚抬起的触点。
  - `rawEvent` 适配器保留的原始事件。

- **示例**

  ```ts
  import type { GestureInput } from 'one-touch'

  const cancel: GestureInput = {
    type: 'cancel',
    timeStamp: 120,
    points: [],
    changedPoints: [],
  }
  ```

- **相关链接**

  [InputType](./core.md#input-type-union) · [TouchPoint](./core.md#touch-point) · [包文档](../packages/core.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/core/src/types.ts)

## GestureInstance {#gesture-instance}

表示独立的核心手势会话。

- **导入** `one-touch`、`one-touch/core`、`@one-touch/core`

- **类型**

  ```ts
  type GestureInstance<TRaw = unknown> = ReturnType<typeof createSession<TRaw>>
  ```

- **详细信息**

  用 `feed` 输入快照，`getState` 读取当前帧，`destroy` 释放实例。

- **示例**

  ```ts
  import type { GestureInstance } from 'one-touch'

  const readFrame = (session: GestureInstance) => session.getState()
  ```

- **相关链接**

  [包文档](../packages/core.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/core/src/core.ts)

## CoreGestureOptions {#core-gesture-options}

配置单个会话的输入处理。

- **导入** `one-touch`、`one-touch/core`、`@one-touch/core`

- **类型**

  ```ts
  interface CoreGestureOptions<TRaw = unknown> {
    pointerCancel?: 'session' | 'contact'
    mapPoint?: (point: Point) => Point
    onInput?: (frame: GestureFrame<TRaw>) => void
  }
  ```

- **详细信息**

  `mapPoint` 将触点转换到应用坐标系，`onInput` 接收处理后的帧。

- **成员**

  - `pointerCancel` 默认为 `'session'`，一个触点取消会结束整个会话。设置 `pointerCancel: 'contact'` 后，`cancel` 帧只保留 `points` 中仍在跟踪且未列入 `changedPoints` 的触点。局部取消时 `isLast` 为 `false`。仅含无关 ID 的取消会被忽略。没有剩余触点、`changedPoints` 为空或调用 `cancel()` 时，整个会话结束。
  - `mapPoint` 将输入坐标映射到场景坐标。
  - `onInput` 接收处理后的输入帧。

- **示例**

  ```ts
  import type { CoreGestureOptions } from 'one-touch'

  const options: CoreGestureOptions = {
    mapPoint: ({ x, y }) => ({ x: x / 2, y: y / 2 }),
  }
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [GestureFrame](./core.md#gesture-frame) · [包文档](../packages/core.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/core/src/types.ts)

## InputType {#input-type-union}

指定一次输入的阶段。

- **导入** `one-touch`、`one-touch/core`、`@one-touch/core`

- **类型**

  ```ts
  type InputType = (typeof INPUT_TYPE)[keyof typeof INPUT_TYPE]
  ```

- **详细信息**

  取值由 `INPUT_TYPE` 的四个字符串常量推导。

- **示例**

  ```ts
  import type { InputType } from 'one-touch'

  const phase: InputType = 'move'
  ```

- **相关链接**

  [INPUT_TYPE](./core.md#input-type) · [包文档](../packages/core.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/core/src/types.ts)

## TouchEventLike {#touch-event-like}

定义触摸事件需要提供的最小结构。

- **导入** `one-touch`、`one-touch/core`、`@one-touch/core`

- **类型**

  ```ts
  interface TouchEventLike {
    readonly timeStamp: number
    readonly touches: ArrayLike<ClientTouch>
    readonly changedTouches: ArrayLike<ClientTouch>
  }
  ```

- **详细信息**

  触点集合可以是数组，也可以是浏览器的 `TouchList`。

- **成员**

  - `timeStamp` 事件时间戳，单位为毫秒。
  - `touches` 全部活动触点。
  - `changedTouches` 发生变化的触点。

- **示例**

  ```ts
  import type { TouchEventLike } from 'one-touch'

  const release: TouchEventLike = {
    timeStamp: 80,
    touches: [],
    changedTouches: [{ identifier: 1, clientX: 12, clientY: 24 }],
  }
  ```

- **相关链接**

  [包文档](../packages/core.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/core/src/input/touch.ts)

## TouchPoint {#touch-point}

描述带有稳定标识符的触点。

- **导入** `one-touch`、`one-touch/core`、`@one-touch/core`

- **类型**

  ```ts
  interface TouchPoint extends Point {
    readonly id: number
    readonly pressure?: number
    readonly pen?: {
      readonly tiltX: number
      readonly tiltY: number
      readonly twist: number
      readonly tangentialPressure: number
    }
  }
  ```

- **详细信息**

  从按下到抬起保持相同的 `id`，可额外提供压力和笔姿态。

- **成员**

  - `id` 触点存续期间保持稳定的标识符。
  - `pressure` 归一化压力。
  - `pen` 笔的倾角、旋转和切向压力。

- **示例**

  ```ts
  import type { TouchPoint } from 'one-touch'

  const contact: TouchPoint = { id: 1, x: 32, y: 48, pressure: 0.5 }
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [包文档](../packages/core.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/core/src/types.ts)
