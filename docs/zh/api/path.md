---
outline: 2
pageClass: api-detail
---

# 路径 {#overview}

## getPathLength() {#get-path-length}

计算开放折线的总长度。

- **导入** `one-touch/path`、`@one-touch/path`

- **类型**

  ```ts
  function getPathLength(points: readonly Point[]): number
  ```

- **参数**

  - `points` 按顺序排列的折线顶点。

- **详细信息**

  依次累加相邻顶点距离，空路径返回零。

- **示例**

  ```ts
  import { getPathLength } from '@one-touch/path'
  const points = [
    { x: 0, y: 0 },
    { x: 3, y: 0 },
    { x: 3, y: 3 },
  ]
  getPathLength(points) // 6
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [包文档](../packages/path.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/path/src/geometry.ts)

## getPathBounds() {#get-path-bounds}

计算包围全部顶点的矩形。

- **导入** `one-touch/path`、`@one-touch/path`

- **类型**

  ```ts
  function getPathBounds(
    points: readonly Point[],
  ): import('@one-touch/math').Rect | undefined
  ```

- **参数**

  - `points` 按顺序排列的折线顶点。

- **详细信息**

  空路径返回 `undefined`。

- **示例**

  ```ts
  import { getPathBounds } from '@one-touch/path'
  const points = [
    { x: 0, y: 0 },
    { x: 3, y: 0 },
    { x: 3, y: 3 },
  ]
  getPathBounds(points) // { x: 0, y: 0, width: 3, height: 3 }
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [Rect](./math-rect.md#rect) · [包文档](../packages/path.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/path/src/geometry.ts)

## getPathDirection() {#get-path-direction}

计算从首点指向末点的屏幕角度。

- **导入** `one-touch/path`、`@one-touch/path`

- **类型**

  ```ts
  function getPathDirection(points: readonly Point[]): number | undefined
  ```

- **参数**

  - `points` 按顺序排列的折线顶点。

- **详细信息**

  端点重合时返回零，少于两个顶点时返回 `undefined`。

- **示例**

  ```ts
  import { getPathDirection } from '@one-touch/path'
  const points = [
    { x: 0, y: 0 },
    { x: 3, y: 0 },
    { x: 3, y: 3 },
  ]
  getPathDirection(points) // 45
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [包文档](../packages/path.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/path/src/geometry.ts)

## isClosedPath() {#is-closed-path}

判断折线是否闭合。

- **导入** `one-touch/path`、`@one-touch/path`

- **类型**

  ```ts
  function isClosedPath(points: readonly Point[], tolerance?: number): boolean
  ```

- **参数**

  - `points` 有序折线顶点。
  - `tolerance` 首尾距离上限，默认为零。

- **详细信息**

  至少需要三个顶点，且首尾距离在容差以内。

- **示例**

  ```ts
  import { isClosedPath } from '@one-touch/path'
  const points = [
    { x: 0, y: 0 },
    { x: 3, y: 0 },
    { x: 3, y: 3 },
  ]
  isClosedPath(points, 5)
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [包文档](../packages/path.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/path/src/geometry.ts)

## getSignedArea() {#get-signed-area}

计算隐式闭合路径的有向面积。

- **导入** `one-touch/path`、`@one-touch/path`

- **类型**

  ```ts
  function getSignedArea(points: readonly Point[]): number
  ```

- **参数**

  - `points` 按顺序排列的折线顶点。

- **详细信息**

  在屏幕坐标中顺时针为正。

- **示例**

  ```ts
  import { getSignedArea } from '@one-touch/path'
  const points = [
    { x: 0, y: 0 },
    { x: 3, y: 0 },
    { x: 3, y: 3 },
  ]
  getSignedArea(points) // 4.5
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [包文档](../packages/path.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/path/src/geometry.ts)

## getClosestPoint() {#get-closest-point}

在折线上查找最近投影点。

- **导入** `one-touch/path`、`@one-touch/path`

- **类型**

  ```ts
  function getClosestPoint(
    points: readonly Point[],
    point: Point,
  ): Point | undefined
  ```

- **参数**

  - `points` 有序折线顶点。
  - `point` 路径坐标系中的查询点。

- **详细信息**

  按路径顺序遍历线段，空路径返回 `undefined`。

- **示例**

  ```ts
  import { getClosestPoint } from '@one-touch/path'
  const points = [
    { x: 0, y: 0 },
    { x: 3, y: 0 },
    { x: 3, y: 3 },
  ]
  getClosestPoint(points, { x: 1, y: 1 }) // { x: 1, y: 0 }
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [包文档](../packages/path.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/path/src/geometry.ts)

## getPointAtLength() {#get-point-at-length}

沿折线按累计弧长取点。

- **导入** `one-touch/path`、`@one-touch/path`

- **类型**

  ```ts
  function getPointAtLength(
    points: readonly Point[],
    length: number,
  ): Point | undefined
  ```

- **参数**

  - `points` 有序折线顶点。
  - `length` 从起点开始的有限距离。

- **详细信息**

  距离超出范围时返回相应端点，空路径返回 `undefined`。

- **示例**

  ```ts
  import { getPointAtLength } from '@one-touch/path'
  const points = [
    { x: 0, y: 0 },
    { x: 3, y: 0 },
    { x: 3, y: 3 },
  ]
  getPointAtLength(points, 4) // { x: 3, y: 1 }
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [包文档](../packages/path.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/path/src/sampling.ts)

## resamplePath() {#resample-path}

按累计距离重新采样路径。

- **导入** `one-touch/path`、`@one-touch/path`

- **类型**

  ```ts
  function resamplePath(points: readonly Point[], spacing: number): Point[]
  ```

- **参数**

  - `points` 有序折线顶点。
  - `spacing` 正且有限的采样间距。

- **详细信息**

  按指定间距生成位置，并保留最后一个端点。

- **示例**

  ```ts
  import { resamplePath } from '@one-touch/path'
  const points = [
    { x: 0, y: 0 },
    { x: 3, y: 0 },
    { x: 3, y: 3 },
  ]
  resamplePath(points, 2) // 4 points
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [包文档](../packages/path.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/path/src/sampling.ts)

## smoothPath() {#smooth-path}

平滑路径的局部抖动。

- **导入** `one-touch/path`、`@one-touch/path`

- **类型**

  ```ts
  function smoothPath(points: readonly Point[]): Point[]
  ```

- **参数**

  - `points` 按顺序排列的折线顶点。

- **详细信息**

  执行一次三角加权平滑，保持首尾位置不变。

- **示例**

  ```ts
  import { smoothPath } from '@one-touch/path'
  const points = [
    { x: 0, y: 0 },
    { x: 3, y: 0 },
    { x: 3, y: 3 },
  ]
  smoothPath(points)
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [包文档](../packages/path.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/path/src/sampling.ts)

## simplifyPath() {#simplify-path}

删除折线中的冗余顶点。

- **导入** `one-touch/path`、`@one-touch/path`

- **类型**

  ```ts
  function simplifyPath(points: readonly Point[], tolerance: number): Point[]
  ```

- **参数**

  - `points` 有序折线顶点。
  - `tolerance` 允许偏离保留线段的最大距离。

- **详细信息**

  使用 Ramer–Douglas–Peucker 算法按容差保留关键转折点。

- **示例**

  ```ts
  import { simplifyPath } from '@one-touch/path'
  const points = [
    { x: 0, y: 0 },
    { x: 3, y: 0 },
    { x: 3, y: 3 },
  ]
  simplifyPath(points, 3) // 2 endpoints
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [包文档](../packages/path.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/path/src/sampling.ts)
