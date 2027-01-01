---
outline: 2
pageClass: api-detail
---

# 运动事件 {#overview}

## MotionEvent {#motion-event}

描述触点中心的运动。

- **导入** `one-touch`、`one-touch/plugin`、`one-touch/recognizers`、`@one-touch/plugin`、`@one-touch/recognizers`

- **类型**

  ```ts
  interface MotionEvent<TRaw = unknown> extends GestureFrame<TRaw> {
    readonly delta: Point
    readonly movement: Point
    readonly velocity: Point
    readonly instantaneousVelocity: Point
    readonly releaseVelocity: Point
    readonly speed: number
    readonly direction: Direction
  }
  ```

- **详细信息**

  `delta` 表示增量，`movement` 表示累计位移，速度字段提供不同采样方式的估计值。

- **成员**

  - `delta` 相对上一帧的位移。
  - `movement` 累计位移。
  - `velocity` 平均速度向量。
  - `instantaneousVelocity` 最近一次采样的速度向量。
  - `releaseVelocity` 松手时估计的速度向量。
  - `speed` 瞬时速度大小。
  - `direction` 最近一帧的移动方向。

- **示例**

  ```ts
  import type { MotionEvent } from 'one-touch'

  const displacement = (event: MotionEvent) => event.movement
  ```

- **相关链接**

  [GestureFrame](./core.md#gesture-frame) · [Point](./math-geometry.md#point) · [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/events.ts)

## PinchEvent {#pinch-event}

描述双指缩放。

- **导入** `one-touch`、`one-touch/plugin`、`one-touch/recognizers`、`@one-touch/plugin`、`@one-touch/recognizers`

- **类型**

  ```ts
  interface PinchEvent<TRaw = unknown> extends GestureFrame<TRaw> {
    readonly scale: number
    readonly deltaScale: number
  }
  ```

- **详细信息**

  `scale` 相对于当前双指的初始间距，`deltaScale` 表示本次缩放变化。

- **成员**

  - `scale` 相对初始间距的倍率。
  - `deltaScale` 相邻采样间的缩放变化。

- **示例**

  ```ts
  import type { PinchEvent } from 'one-touch'

  const zoom = (event: PinchEvent) => event.scale
  ```

- **相关链接**

  [GestureFrame](./core.md#gesture-frame) · [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/events.ts)

## RotateEvent {#rotate-event}

描述屏幕坐标系中的旋转。

- **导入** `one-touch`、`one-touch/plugin`、`one-touch/recognizers`、`@one-touch/plugin`、`@one-touch/recognizers`

- **类型**

  ```ts
  interface RotateEvent<TRaw = unknown> extends GestureFrame<TRaw> {
    readonly rotation: number
    readonly deltaRotation: number
  }
  ```

- **详细信息**

  `rotation` 表示累计角度，`deltaRotation` 表示本帧变化，顺时针为正。

- **成员**

  - `rotation` 累计顺时针角度。
  - `deltaRotation` 相邻采样间的角度变化。

- **示例**

  ```ts
  import type { RotateEvent } from 'one-touch'

  const turn = (event: RotateEvent) => event.deltaRotation
  ```

- **相关链接**

  [GestureFrame](./core.md#gesture-frame) · [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/events.ts)

## TwoFingerPanEvent {#two-finger-pan-event}

描述同一对触点连续移动时的中心运动。

- **导入** `one-touch`、`one-touch/plugin`、`one-touch/recognizers`、`@one-touch/plugin`、`@one-touch/recognizers`

- **类型**

  ```ts
  type TwoFingerPanEvent<TRaw = unknown> = MotionEvent<TRaw>
  ```

- **详细信息**

  沿用 `MotionEvent` 的位移和速度字段。

- **示例**

  ```ts
  import type { TwoFingerPanEvent } from 'one-touch'

  const offset = (event: TwoFingerPanEvent) => event.delta
  ```

- **相关链接**

  [MotionEvent](./motion-events.md#motion-event) · [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/events.ts)

## TransformEvent {#transform-event}

描述跨触点变化的复合变换。

- **导入** `one-touch`、`one-touch/plugin`、`one-touch/recognizers`、`@one-touch/plugin`、`@one-touch/recognizers`

- **类型**

  ```ts
  interface TransformEvent<TRaw = unknown>
    extends MotionEvent<TRaw>, PinchEvent<TRaw>, RotateEvent<TRaw> {
    readonly translation: Point
    readonly matrix: Matrix
  }
  ```

- **详细信息**

  可直接使用 `matrix` 映射内容，避免重复叠加各分量。

- **成员**

  - `translation` 累计平移量。
  - `matrix` 从初始坐标到当前坐标的仿射矩阵。

- **示例**

  ```ts
  import type { TransformEvent } from 'one-touch'

  const mapping = (event: TransformEvent) => event.matrix
  ```

- **相关链接**

  [MotionEvent](./motion-events.md#motion-event) · [PinchEvent](./motion-events.md#pinch-event) · [RotateEvent](./motion-events.md#rotate-event) · [Point](./math-geometry.md#point) · [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/events.ts)
