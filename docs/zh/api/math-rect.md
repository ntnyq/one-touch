---
outline: 2
pageClass: api-detail
---

# 矩形 {#overview}

## getBoundingRect() {#get-bounding-rect}

计算点集的最小轴对齐包围矩形。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  function getBoundingRect(points: readonly Point[]): Rect | undefined
  ```

- **参数**

  - `points` 使用相同坐标系的点集。

- **详细信息**

  空点集返回 `undefined`。

- **示例**

  ```ts
  import { getBoundingRect } from 'one-touch/math'
  getBoundingRect([
    { x: 1, y: 2 },
    { x: 4, y: 6 },
  ]) // {x:1,y:2,width:3,height:4}
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [Rect](./math-rect.md#rect) · [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/rect.ts)

## getUnionRect() {#get-union-rect}

计算同时覆盖两个矩形的最小轴对齐矩形。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  function getUnionRect(a: Rect, b: Rect): Rect
  ```

- **参数**

  - `a` 第一个矩形。
  - `b` 第二个矩形。

- **详细信息**

  结果包含两个矩形之间的空隙。

- **示例**

  ```ts
  import { getUnionRect } from 'one-touch/math'
  const box = { x: 0, y: 0, width: 2, height: 2 }
  getUnionRect(box, { ...box, x: 3 }).width // 5
  ```

- **相关链接**

  [Rect](./math-rect.md#rect) · [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/rect.ts)

## getIntersectionRect() {#get-intersection-rect}

计算两个矩形的重叠区域。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  function getIntersectionRect(a: Rect, b: Rect): Rect | undefined
  ```

- **参数**

  - `a` 第一个矩形。
  - `b` 第二个矩形。

- **详细信息**

  相交面积为零时返回 `undefined`。

- **示例**

  ```ts
  import { getIntersectionRect } from 'one-touch/math'
  const box = { x: 0, y: 0, width: 2, height: 2 }
  getIntersectionRect(box, { ...box, x: 1 })?.width // 1
  ```

- **相关链接**

  [Rect](./math-rect.md#rect) · [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/rect.ts)

## intersectsRect() {#intersects-rect}

判断两个矩形是否有正面积的重叠。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  function intersectsRect(a: Rect, b: Rect): boolean
  ```

- **参数**

  - `a` 第一个矩形。
  - `b` 第二个矩形。

- **详细信息**

  仅边缘接触或矩形面积为零时返回 `false`。

- **示例**

  ```ts
  import { intersectsRect } from 'one-touch/math'
  const box = { x: 0, y: 0, width: 2, height: 2 }
  intersectsRect(box, { ...box, x: 2 })
  ```

- **相关链接**

  [Rect](./math-rect.md#rect) · [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/rect.ts)

## containsPoint() {#contains-point}

判断点是否落在矩形内。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  function containsPoint(rect: Rect, point: Point): boolean
  ```

- **参数**

  - `rect` 目标矩形。
  - `point` 查询位置。

- **详细信息**

  四条边和角点均计入内部。

- **示例**

  ```ts
  import { containsPoint } from 'one-touch/math'
  containsPoint({ x: 0, y: 0, width: 10, height: 10 }, { x: 5, y: 0 })
  ```

- **相关链接**

  [Rect](./math-rect.md#rect) · [Point](./math-geometry.md#point) · [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/rect.ts)

## getIntersectionArea() {#get-intersection-area}

计算两个矩形的相交面积。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  function getIntersectionArea(a: Rect, b: Rect): number
  ```

- **参数**

  - `a` 第一个矩形。
  - `b` 第二个矩形。

- **详细信息**

  矩形分离或仅边缘接触时返回零。

- **示例**

  ```ts
  import { getIntersectionArea } from 'one-touch/math'
  const box = { x: 0, y: 0, width: 10, height: 10 }
  getIntersectionArea(box, { ...box, x: 5 }) // 50
  ```

- **相关链接**

  [Rect](./math-rect.md#rect) · [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/rect.ts)

## Rect {#rect}

表示以左上角为原点的轴对齐矩形。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  interface Rect extends Point {
    readonly width: number
    readonly height: number
  }
  ```

- **详细信息**

  `width` 和 `height` 均为非负值。

- **成员**

  - `width` 矩形宽度。
  - `height` 矩形高度。

- **示例**

  ```ts
  import type { Rect } from 'one-touch/math'

  const bounds: Rect = { x: 0, y: 0, width: 200, height: 120 }
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/rect.ts)
