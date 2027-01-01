---
outline: 2
pageClass: api-detail
---

# 吸附 {#overview}

## snapToGrid() {#snap-to-grid}

将坐标吸附到以原点为基准的网格。

- **导入** `one-touch/constraints`、`@one-touch/constraints`

- **类型**

  ```ts
  function snapToGrid(grid: Partial<Point>): Constraint<Point>
  ```

- **参数**

  - `grid` 各轴的非负间距，零或省略表示该轴不吸附。

- **详细信息**

  横纵坐标分别取整。

- **示例**

  ```ts
  import { snapToGrid } from 'one-touch/constraints'
  snapToGrid({ x: 5 })({ x: 4, y: 3 }) // {x:5,y:3}
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [Constraint](./constraints.md#constraint) · [包文档](../packages/constraints.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/snap.ts)

## snapToAngles() {#snap-to-angles}

吸附连续旋转角度。

- **导入** `one-touch/constraints`、`@one-touch/constraints`

- **类型**

  ```ts
  function snapToAngles(
    angles: readonly number[],
    tolerance: number,
  ): Constraint<number>
  ```

- **参数**

  - `angles` 候选角度列表。
  - `tolerance` 允许修正的角度，范围为 0 至 180 度。

- **详细信息**

  保留已完成的整圈数，便于连续旋转。

- **示例**

  ```ts
  import { snapToAngles } from 'one-touch/constraints'
  snapToAngles([90], 5)(448) // 450
  ```

- **相关链接**

  [Constraint](./constraints.md#constraint) · [包文档](../packages/constraints.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/snap.ts)

## snapToAnchors() {#snap-to-anchors}

将点吸附到范围内最近的锚点。

- **导入** `one-touch/constraints`、`@one-touch/constraints`

- **类型**

  ```ts
  function snapToAnchors(
    anchors: readonly Point[],
    tolerance: number,
  ): Constraint<Point>
  ```

- **参数**

  - `anchors` 非空锚点列表。
  - `tolerance` 局部坐标中的最大吸附距离。

- **详细信息**

  多个锚点等距时使用最先出现的锚点。

- **示例**

  ```ts
  import { snapToAnchors } from 'one-touch/constraints'
  snapToAnchors([{ x: 1, y: 2 }], 2)({ x: 2, y: 2 }) // {x:1,y:2}
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [Constraint](./constraints.md#constraint) · [包文档](../packages/constraints.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/snap.ts)

## snapToGuides() {#snap-to-guides}

分别将横纵坐标吸附到最近的参考线。

- **导入** `one-touch/constraints`、`@one-touch/constraints`

- **类型**

  ```ts
  function snapToGuides(
    guides: {
      x?: readonly number[]
      y?: readonly number[]
    },
    tolerance: number,
  ): Constraint<Point>
  ```

- **参数**

  - `guides` 垂直线的横坐标和水平线的纵坐标。
  - `tolerance` 最大吸附距离。

- **详细信息**

  两个方向可以来自不同的参考线。

- **示例**

  ```ts
  import { snapToGuides } from 'one-touch/constraints'
  snapToGuides({ y: [5] }, 1)({ x: 2, y: 4 }) // {x:2,y:5}
  ```

- **相关链接**

  [Constraint](./constraints.md#constraint) · [Point](./math-geometry.md#point) · [包文档](../packages/constraints.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/snap.ts)
