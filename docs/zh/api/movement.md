---
outline: 2
pageClass: api-detail
---

# 移动、缩放与旋转 {#overview}

## createMove() {#create-move}

计算矩形的拖动结果。

- **导入** `one-touch/interactions`、`@one-touch/interactions`

- **类型**

  ```ts
  function createMove(options?: MoveOptions): (
    initialRect: Rect,
    movement: Point,
  ) => {
    initialRect: Rect
    rect: {
      x: number
      y: number
      width: number
      height: number
    }
    deltaRect: {
      x: number
      y: number
      width: number
      height: number
    }
  }
  ```

- **参数**

  - `options` 固定容器和网格间距。

- **详细信息**

  根据原始矩形和累计位移先吸附左上角，再将整个矩形限制在边界内。

- **示例**

  ```ts
  import { createMove } from 'one-touch/interactions'
  const move = createMove({ grid: { x: 10 } })
  move({ x: 20, y: 30, width: 100, height: 80 }, { x: 126, y: 83 }).rect.x // 150
  ```

- **相关链接**

  [MoveOptions](./movement.md#move-options) · [Rect](./math-rect.md#rect) · [Point](./math-geometry.md#point) · [包文档](../packages/interactions.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/move.ts)

## createRotate() {#create-rotate}

围绕固定支点累计最短转角。

- **导入** `one-touch/interactions`、`@one-touch/interactions`

- **类型**

  ```ts
  function createRotate(options: RotateOptions): (
    previous: Point,
    current: Point,
    rawRotation?: number,
  ) => {
    deltaRotation: number
    rawRotation: number
    rotation: number
  }
  ```

- **参数**

  - `options` 中心和可选的显示吸附角度。

- **详细信息**

  连续传入前后位置和上次的 `rawRotation`，初始值为零。指针位于支点时角度增量为零。

- **示例**

  ```ts
  import { createRotate } from 'one-touch/interactions'
  const rotate = createRotate({ center: { x: 0, y: 0 } })
  rotate({ x: 1, y: 0 }, { x: 0, y: 1 }).rotation // 90
  ```

- **相关链接**

  [RotateOptions](./movement.md#rotate-options) · [Point](./math-geometry.md#point) · [包文档](../packages/interactions.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/rotate.ts)

## createResize() {#create-resize}

根据拖动手柄调整矩形尺寸。

- **导入** `one-touch/interactions`、`@one-touch/interactions`

- **类型**

  ```ts
  function createResize(options: ResizeOptions): (
    initialRect: Rect,
    movement: Point,
  ) => {
    initialRect: Rect
    edges: {
      left?: boolean
      top?: boolean
      right?: boolean
      bottom?: boolean
    }
    deltaRect: {
      x: number
      y: number
      width: number
      height: number
    }
    rect: {
      x: number
      y: number
      width: number
      height: number
    }
  }
  ```

- **参数**

  - `options` 当前手柄的固定约束。

- **详细信息**

  传入原始矩形和累计位移，同时考虑边缘方向、尺寸限制和宽高比。

- **示例**

  ```ts
  import { createResize } from 'one-touch/interactions'
  const resize = createResize({ edges: { left: true } })
  resize({ x: 0, y: 0, width: 100, height: 50 }, { x: 20, y: 0 }).rect.width // 80
  ```

- **相关链接**

  [ResizeOptions](./movement.md#resize-options) · [Rect](./math-rect.md#rect) · [Point](./math-geometry.md#point) · [包文档](../packages/interactions.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/resize.ts)

## createGroupTransform() {#create-group-transform}

围绕共同支点变换一组原始矩形。

- **导入** `one-touch/interactions`、`@one-touch/interactions`

- **类型**

  ```ts
  function createGroupTransform(
    items: readonly Rect[],
    pivot: Point,
  ): (
    center: Point,
    scale: number,
    rotation: number,
  ) => {
    matrix: import('@one-touch/math').Matrix
    rects: Rect[]
  }
  ```

- **参数**

  - `items` 按绘制顺序排列的原始矩形。
  - `pivot` 局部坐标系中的初始支点。

- **详细信息**

  传入新支点、累计倍率和顺时针角度，得到公共矩阵和变换结果。

- **示例**

  ```ts
  import { createGroupTransform } from 'one-touch/interactions'
  const box = { x: 0, y: 0, width: 2, height: 2 }
  createGroupTransform([box], box)({ x: 5, y: 0 }, 2, 0).rects[0]?.width // 4
  ```

- **相关链接**

  [Rect](./math-rect.md#rect) · [Point](./math-geometry.md#point) · [Matrix](./math-matrix.md#matrix) · [包文档](../packages/interactions.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/group.ts)

## createPathDrag() {#create-path-drag}

创建沿折线拖动的投影函数。

- **导入** `one-touch/interactions`、`@one-touch/interactions`

- **类型**

  ```ts
  function createPathDrag(
    vertices: readonly Point[],
  ): (pointer: Point, grabOffset?: Point) => Point
  ```

- **参数**

  - `vertices` 非空的有序路径，创建时复制一次。

- **详细信息**

  传入指针位置和可选的按下偏移，得到路径上的最近位置。

- **示例**

  ```ts
  import { createPathDrag } from 'one-touch/interactions'
  createPathDrag([
    { x: 0, y: 0 },
    { x: 10, y: 0 },
  ])({ x: 4, y: 8 }) // {x:4,y:0}
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [包文档](../packages/interactions.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/controls.ts)

## MoveOptions {#move-options}

设置平移过程中的边界和网格。

- **导入** `one-touch/interactions`、`@one-touch/interactions`

- **类型**

  ```ts
  interface MoveOptions {
    bounds?: Rect
    grid?: Partial<Point>
  }
  ```

- **详细信息**

  使用与拖动位移相同的坐标单位。

- **成员**

  - `bounds` 移动范围。
  - `grid` 网格间距。

- **示例**

  ```ts
  import type { MoveOptions } from 'one-touch/interactions'

  type Limits = MoveOptions['bounds']
  ```

- **相关链接**

  [Rect](./math-rect.md#rect) · [Point](./math-geometry.md#point) · [包文档](../packages/interactions.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/types.ts)

## RotateOptions {#rotate-options}

配置固定旋转中心和显示角度吸附。

- **导入** `one-touch/interactions`、`@one-touch/interactions`

- **类型**

  ```ts
  interface RotateOptions {
    center: Point
    snapAngles?: readonly number[]
    snapTolerance?: number
  }
  ```

- **详细信息**

  计算后续增量时使用未吸附的累计角度。

- **成员**

  - `center` 固定旋转中心。
  - `snapAngles` 候选吸附角度。
  - `snapTolerance` 允许吸附的角度偏差。

- **示例**

  ```ts
  import type { RotateOptions } from 'one-touch/interactions'

  const options: RotateOptions = {
    center: { x: 10, y: 10 },
    snapAngles: [0, 90],
  }
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [包文档](../packages/interactions.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/types.ts)

## ResizeEdges {#resize-edges}

指定参与缩放的矩形边。

- **导入** `one-touch/interactions`、`@one-touch/interactions`

- **类型**

  ```ts
  interface ResizeEdges {
    left?: boolean
    top?: boolean
    right?: boolean
    bottom?: boolean
  }
  ```

- **详细信息**

  边缘手柄激活一条边，角点手柄激活两条相邻边。

- **成员**

  - `left` 左侧手柄。
  - `top` 上侧手柄。
  - `right` 右侧手柄。
  - `bottom` 下侧手柄。

- **示例**

  ```ts
  import type { ResizeEdges } from 'one-touch/interactions'

  const handle: ResizeEdges = { right: true, bottom: true }
  ```

- **相关链接**

  [包文档](../packages/interactions.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/types.ts)

## ResizeOptions {#resize-options}

定义轴对齐矩形的缩放规则。

- **导入** `one-touch/interactions`、`@one-touch/interactions`

- **类型**

  ```ts
  interface ResizeOptions {
    edges: ResizeEdges
    minSize?: Partial<Pick<Rect, 'width' | 'height'>>
    maxSize?: Partial<Pick<Rect, 'width' | 'height'>>
    bounds?: Rect
    aspectRatio?: number
    grid?: Partial<Point>
  }
  ```

- **详细信息**

  可组合手柄方向、尺寸范围、容器边界、宽高比和网格。

- **成员**

  - `edges` 激活的边。
  - `minSize` 最小尺寸。
  - `maxSize` 最大尺寸。
  - `bounds` 容器边界。
  - `aspectRatio` 宽高比。
  - `grid` 网格间距。

- **示例**

  ```ts
  import type { ResizeOptions } from 'one-touch/interactions'

  const options: ResizeOptions = { edges: { right: true } }
  ```

- **相关链接**

  [ResizeEdges](./movement.md#resize-edges) · [Rect](./math-rect.md#rect) · [Point](./math-geometry.md#point) · [包文档](../packages/interactions.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/types.ts)
