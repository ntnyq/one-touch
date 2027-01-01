---
outline: 2
pageClass: api-detail
---

# 边缘滚动 {#overview}

## createAutoScroll() {#create-auto-scroll}

计算一帧的边缘滚动位移。

- **导入** `one-touch/interactions`、`@one-touch/interactions`

- **类型**

  ```ts
  function createAutoScroll(
    options?: EdgeScrollOptions,
  ): (viewport: Rect, pointer: Point | null, deltaMs: number) => Point
  ```

- **参数**

  - `options` 两个方向共用的边缘速度曲线。

- **详细信息**

  传入视口、指针和帧时长，由宿主应用结果。松手时传入 `null`。

- **示例**

  ```ts
  import { createAutoScroll } from 'one-touch/interactions'
  createAutoScroll()(
    { x: 0, y: 0, width: 200, height: 200 },
    { x: 0, y: 100 },
    10,
  ).x // -8
  ```

- **相关链接**

  [EdgeScrollOptions](./edge-scroll.md#edge-scroll-options) · [Rect](./math-rect.md#rect) · [Point](./math-geometry.md#point) · [包文档](../packages/interactions.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/scroll.ts)

## createEdgeVelocity() {#create-edge-velocity}

创建边缘滚动速度计算函数。

- **导入** `one-touch/interactions`、`@one-touch/interactions`

- **类型**

  ```ts
  function createEdgeVelocity(
    options?: EdgeScrollOptions,
  ): (position: number, extent: number) => number
  ```

- **参数**

  - `options` 距离阈值、最大速度和曲线指数。

- **详细信息**

  传入局部坐标和可见区域长度，返回带方向的速度。

- **示例**

  ```ts
  import { createEdgeVelocity } from 'one-touch/interactions'
  createEdgeVelocity()(30, 200) // -200 units per second
  ```

- **相关链接**

  [EdgeScrollOptions](./edge-scroll.md#edge-scroll-options) · [包文档](../packages/interactions.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/scroll.ts)

## EdgeScrollOptions {#edge-scroll-options}

配置滚动区域两端的速度曲线。

- **导入** `one-touch/interactions`、`@one-touch/interactions`

- **类型**

  ```ts
  interface EdgeScrollOptions {
    threshold?: number
    maxSpeed?: number
    acceleration?: number
  }
  ```

- **详细信息**

  通过阈值、最大速度和加速度参数控制边缘响应。

- **成员**

  - `threshold` 开始加速的边缘距离。
  - `maxSpeed` 边缘处的最大速度。
  - `acceleration` 速度曲线的指数。

- **示例**

  ```ts
  import type { EdgeScrollOptions } from 'one-touch/interactions'

  const options: EdgeScrollOptions = { threshold: 32 }
  ```

- **相关链接**

  [包文档](../packages/interactions.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/types.ts)
