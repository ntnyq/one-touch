---
outline: 2
pageClass: api-detail
---

# 仿射变换 {#overview}

## composeTransform() {#compose-transform}

在已有矩阵之后叠加屏幕坐标系中的平移、旋转和等比缩放。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  function composeTransform(
    matrix: Matrix,
    from: Point,
    to: Point,
    change: {
      deltaScale: number
      deltaRotation: number
    },
  ): Matrix
  ```

- **参数**

  - `matrix` 已累计的映射矩阵。
  - `from` 上一帧的中心。
  - `to` 当前中心。
  - `change` 本帧的增量变换。

- **详细信息**

  结果将上一次的变换中心映射到当前中心。

- **示例**

  ```ts
  import { composeTransform } from 'one-touch/math'
  const pivot = { x: 10, y: 0 }
  composeTransform([1, 0, 0, 1, 0, 0], pivot, pivot, {
    deltaScale: 2,
    deltaRotation: 0,
  }) // [2, 0, 0, 2, -10, 0]
  ```

- **相关链接**

  [Matrix](./math-matrix.md#matrix) · [Point](./math-geometry.md#point) · [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/core.ts)

## createCanvasMapper() {#create-canvas-mapper}

创建从视口到 Canvas 或 WebGL 场景的坐标映射函数。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  function createCanvasMapper(options?: {
    left?: number
    top?: number
    pixelRatio?: number
    matrix?: Matrix
  }): (point: Point) => Point
  ```

- **参数**

  - `options` 元素偏移、每个 CSS 像素对应的画布像素数和场景矩阵，默认分别为零、一和单位矩阵。

- **详细信息**

  将结果传给 `mapPoint`，布局或视图矩阵变化后重新计算映射。

- **示例**

  ```ts
  import { createCanvasMapper } from 'one-touch/math'
  const map = createCanvasMapper({ left: 10, pixelRatio: 2 })
  map({ x: 15, y: 3 }) // { x: 10, y: 6 }
  ```

- **相关链接**

  [Matrix](./math-matrix.md#matrix) · [Point](./math-geometry.md#point) · [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/canvas.ts)

## multiplyMatrix() {#multiply-matrix}

计算两个仿射矩阵的乘积。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  function multiplyMatrix(left: Matrix, right: Matrix): Matrix
  ```

- **参数**

  - `left` 后执行的矩阵。
  - `right` 先执行的矩阵。

- **返回值**

  返回左矩阵乘右矩阵的结果，对点应用时先执行右侧变换。

- **示例**

  ```ts
  import { multiplyMatrix } from 'one-touch/math'
  multiplyMatrix([2, 0, 0, 2, 0, 0], [1, 0, 0, 1, 3, 4]) // [2,0,0,2,6,8]
  ```

- **相关链接**

  [Matrix](./math-matrix.md#matrix) · [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/matrix.ts)

## invertMatrix() {#invert-matrix}

计算仿射变换的逆矩阵。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  function invertMatrix(matrix: Matrix): Matrix
  ```

- **参数**

  - `matrix` 正向变换矩阵。

- **详细信息**

  矩阵奇异或逆矩阵系数非有限时抛出 `RangeError`。

- **示例**

  ```ts
  import { invertMatrix } from 'one-touch/math'
  invertMatrix([1, 0, 0, 1, 3, 4]) // [1,0,0,1,-3,-4]
  ```

- **相关链接**

  [Matrix](./math-matrix.md#matrix) · [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/matrix.ts)

## transformPoint() {#transform-point}

将仿射矩阵应用到一个点。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  function transformPoint(matrix: Matrix, point: Point): Point
  ```

- **参数**

  - `matrix` 仿射矩阵。
  - `point` 原始坐标。

- **返回值**

  返回目标坐标系中的位置。

- **示例**

  ```ts
  import { transformPoint } from 'one-touch/math'
  transformPoint([2, 0, 0, 2, 3, 4], { x: 1, y: 2 }) // {x:5,y:8}
  ```

- **相关链接**

  [Matrix](./math-matrix.md#matrix) · [Point](./math-geometry.md#point) · [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/matrix.ts)

## transformRect() {#transform-rect}

变换矩形的四个角。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  function transformRect(matrix: Matrix, rect: Rect): Rect
  ```

- **参数**

  - `matrix` 仿射矩阵。
  - `rect` 原始矩形。

- **返回值**

  返回目标坐标系中包围所有角点的轴对齐矩形。

- **示例**

  ```ts
  import { transformRect } from 'one-touch/math'
  transformRect([0, 1, -1, 0, 0, 0], { x: 0, y: 0, width: 3, height: 2 }) // {x:-2,y:0,width:2,height:3}
  ```

- **相关链接**

  [Matrix](./math-matrix.md#matrix) · [Rect](./math-rect.md#rect) · [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/matrix.ts)

## Matrix {#matrix}

表示 Canvas 和 CSS 使用的二维仿射矩阵。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  type Matrix = readonly [number, number, number, number, number, number]
  ```

- **详细信息**

  系数依次为 `a`、`b`、`c`、`d`、`e`、`f`，最后两项表示平移。

- **示例**

  ```ts
  import type { Matrix } from 'one-touch/math'

  const translate: Matrix = [1, 0, 0, 1, 12, 24]
  ```

- **相关链接**

  [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/types.ts)
