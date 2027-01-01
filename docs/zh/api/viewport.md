---
outline: 2
pageClass: api-detail
---

# 视口与边界 {#overview}

## createSnap() {#create-snap}

创建考虑速度和方向的吸附目标选择器。

- **导入** `one-touch/physics`、`@one-touch/physics`

- **类型**

  ```ts
  function createSnap(
    points: readonly number[],
    options?: SnapOptions,
  ): (position: number, velocity: number) => number
  ```

- **参数**

  - `points` 非空的有限目标值列表。
  - `options` 快速甩动阈值和预测时间。

- **详细信息**

  传入当前位置和每毫秒的有符号速度，结合预计移动距离选择目标。

- **示例**

  ```ts
  import { createSnap } from 'one-touch/physics'
  createSnap([0, 100, 200])(10, 0.5) // 100
  ```

- **相关链接**

  [SnapOptions](./viewport.md#snap-options) · [包文档](../packages/physics.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/motion.ts)

## createTransformMapper() {#create-transform-mapper}

将累计变换映射为显示结果。

- **导入** `one-touch/physics`、`@one-touch/physics`

- **类型**

  ```ts
  function createTransformMapper(options?: TransformMappingOptions): (sample: {
    scale: number
    rotation: number
    center: NonNullable<TransformMappingOptions['origin']>
  }) => {
    scale: number
    rotation: number
    origin: {
      x: number
      y: number
    }
  }
  ```

- **参数**

  - `options` 灵敏度、可选的吸附角度和固定支点。

- **详细信息**

  传入变换事件或缩放、旋转和中心数据，原始事件保持不变。

- **示例**

  ```ts
  import { createTransformMapper } from 'one-touch/physics'
  const map = createTransformMapper({
    scaleSensitivity: 0.5,
    snapAngles: [0, 90],
  })
  map({ scale: 4, rotation: 448, center: { x: 10, y: 20 } })
  ```

- **相关链接**

  [TransformMappingOptions](./viewport.md#transform-mapping-options) · [包文档](../packages/physics.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/transform.ts)

## createViewport() {#create-viewport}

管理适配容器的内容视口。

- **导入** `one-touch/physics`、`@one-touch/physics`

- **类型**

  ```ts
  function createViewport(
    size: () => {
      width: number
      height: number
    },
    maxScale: number,
  ): {
    getState: () => View
    interrupt: () => void
    restore: (next: View) => View
    zoom(value: number, options?: { pivot?: Offset; delta?: Offset }): View
    pan(delta: Offset, extent?: number): View
    release(
      velocity: Offset,
      points?: {
        x?: readonly number[]
        y?: readonly number[]
      },
    ): (elapsed: number) => {
      view: View
      isDone: boolean
    }
  }
  ```

- **参数**

  - `size` 返回当前适配尺寸的函数，单位为像素。
  - `maxScale` 最大倍率，至少为一。

- **详细信息**

  使用经过的时间推进运动，支持中途打断并切换到新的视图操作。

  `zoom(value, options?)` 先应用像素位移 `options.delta`，再围绕焦点 `options.pivot` 缩放。焦点用相对视口中心的像素偏移表示。位移默认为零，焦点默认为视口中心。绝对倍率限制在 1 到 `maxScale` 之间，缩放后按内容边界限制平移范围。

- **示例**

  ```ts
  import { createViewport } from 'one-touch/physics'
  const view = createViewport(() => ({ width: 200, height: 100 }), 4)
  view.zoom(2, { pivot: { x: 20, y: 0 } })
  const sample = view.release({ x: 1, y: 0 })
  sample(16)
  view.interrupt()
  ```

- **相关链接**

  [包文档](../packages/physics.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/viewport.ts)

## clamp() {#clamp}

将数值限制在闭区间内。

- **导入** `one-touch/physics`、`@one-touch/physics`

- **类型**

  ```ts
  function clamp(value: number, min: number, max: number): number
  ```

- **参数**

  - `value` 输入值。
  - `min` 下界。
  - `max` 上界。

- **详细信息**

  超出范围时返回最近的边界值。

- **示例**

  ```ts
  import { clamp } from 'one-touch/physics'
  clamp(12, 0, 10) // 10
  ```

- **相关链接**

  [包文档](../packages/physics.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/core.ts)

## rubberband() {#rubberband}

压缩越过边界的位移。

- **导入** `one-touch/physics`、`@one-touch/physics`

- **类型**

  ```ts
  function rubberband(
    value: number,
    min: number,
    max: number,
    extent: number,
  ): number
  ```

- **参数**

  - `value` 输入位置。
  - `min` 下界。
  - `max` 上界。
  - `extent` 越界显示距离的正上限。

- **详细信息**

  将原始位置映射为带有阻力效果的显示位置。

- **示例**

  ```ts
  import { rubberband } from 'one-touch/physics'
  rubberband(120, 0, 100, 20) // 110
  ```

- **相关链接**

  [包文档](../packages/physics.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/core.ts)

## snap() {#snap}

查找距离当前位置最近的目标值。

- **导入** `one-touch/physics`、`@one-touch/physics`

- **类型**

  ```ts
  function snap(value: number, points: readonly number[]): number
  ```

- **参数**

  - `value` 输入位置。
  - `points` 非空目标值列表。

- **详细信息**

  多个目标等距时返回最先出现的目标。

- **示例**

  ```ts
  import { snap } from 'one-touch/physics'
  snap(7, [0, 10]) // 10
  ```

- **相关链接**

  [包文档](../packages/physics.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/core.ts)

## SnapOptions {#snap-options}

配置带方向的松手吸附策略。

- **导入** `one-touch/physics`、`@one-touch/physics`

- **类型**

  ```ts
  interface SnapOptions {
    readonly threshold?: number
    readonly projection?: number
  }
  ```

- **详细信息**

  结合速度阈值和投影参数选择目标。

- **成员**

  - `threshold` 快速滑动的速度阈值。
  - `projection` 预测移动距离的时间窗口。

- **示例**

  ```ts
  import type { SnapOptions } from 'one-touch/physics'

  const options: SnapOptions = { threshold: 0.3, projection: 120 }
  ```

- **相关链接**

  [包文档](../packages/physics.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/types.ts)

## TransformMappingOptions {#transform-mapping-options}

配置累计变换的显示方式。

- **导入** `one-touch/physics`、`@one-touch/physics`

- **类型**

  ```ts
  interface TransformMappingOptions {
    readonly scaleSensitivity?: number
    readonly rotationSensitivity?: number
    readonly snapAngles?: readonly number[]
    readonly snapTolerance?: number
    readonly origin?: {
      readonly x: number
      readonly y: number
    }
  }
  ```

- **详细信息**

  可调整缩放与旋转灵敏度、原点和吸附角度，角度使用度。

- **成员**

  - `scaleSensitivity` 缩放灵敏度。
  - `rotationSensitivity` 旋转灵敏度。
  - `snapAngles` 候选吸附角度。
  - `snapTolerance` 角度容差。
  - `origin` 固定变换原点。

- **示例**

  ```ts
  import type { TransformMappingOptions } from 'one-touch/physics'

  const options: TransformMappingOptions = {
    snapAngles: [0, 90, 180],
    snapTolerance: 4,
  }
  ```

- **相关链接**

  [包文档](../packages/physics.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/types.ts)
