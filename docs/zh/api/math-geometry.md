---
outline: 2
pageClass: api-detail
---

# 几何计算 {#overview}

## getDistance() {#get-distance}

计算两点之间的欧几里得距离。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  function getDistance(a: Point, b: Point): number

  interface Point {
    readonly x: number
    readonly y: number
  }
  ```

- **参数**

  `a` 为起点，`b` 为终点。两个点应使用相同的坐标系。

- **返回值**

  返回两点间的直线距离，单位与输入坐标一致。两点重合时返回 `0`。

- **详细信息**

  可用于计算双指间距或拖动位移。计算拖动位移时，传入按下位置和当前位置。计算移动路径长度时，累加相邻采样点之间的距离。

- **示例**

  ```ts
  import { getDistance } from 'one-touch/math'

  const start = { x: 0, y: 0 }
  const end = { x: 3, y: 4 }

  getDistance(start, end) // 5
  ```

- **相关链接**

  [数学工具](../packages/math.md) · [GestureFrame](./core.md#gesture-frame) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/core.ts)

## getAngle() {#get-angle}

计算两点连线相对屏幕水平正轴的角度。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  function getAngle(a: Point, b: Point): number
  ```

- **参数**

  - `a` 起点。
  - `b` 终点。

- **详细信息**

  顺时针为正，两个点重合时返回零度。

- **示例**

  ```ts
  import { getAngle } from 'one-touch/math'
  getAngle({ x: 0, y: 0 }, { x: 0, y: 1 }) // 90
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/core.ts)

## getCenter() {#get-center}

计算所有触点坐标的算术平均值。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  function getCenter(points: readonly Point[]): Point | undefined
  ```

- **参数**

  - `points` 同一坐标系中的触点集合。

- **详细信息**

  没有触点时返回 `undefined`。

- **示例**

  ```ts
  import { getCenter } from 'one-touch/math'
  getCenter([
    { x: 1, y: 2 },
    { x: 3, y: 4 },
  ]) // { x: 2, y: 3 }
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/core.ts)

## getClosestPointOnSegment() {#get-closest-point-on-segment}

计算线段上距离给定点最近的位置。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  function getClosestPointOnSegment(a: Point, b: Point, point: Point): Point
  ```

- **参数**

  - `a` 线段起点。
  - `b` 线段终点。
  - `point` 查询位置。

- **详细信息**

  投影超出线段时取最近端点，两个端点重合时返回该位置。

- **示例**

  ```ts
  import { getClosestPointOnSegment } from 'one-touch/math'
  getClosestPointOnSegment({ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 2, y: 3 }) // {x:2,y:0}
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/shapes.ts)

## containsCirclePoint() {#contains-circle-point}

判断点是否位于闭圆盘内。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  function containsCirclePoint(
    center: Point,
    radius: number,
    point: Point,
  ): boolean
  ```

- **参数**

  - `center` 圆心。
  - `radius` 有限的非负半径。
  - `point` 查询位置。

- **详细信息**

  圆周上的点也返回 `true`。

- **示例**

  ```ts
  import { containsCirclePoint } from 'one-touch/math'
  containsCirclePoint({ x: 0, y: 0 }, 5, { x: 3, y: 4 })
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/shapes.ts)

## containsPolygonPoint() {#contains-polygon-point}

使用奇偶规则判断点是否在多边形内。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  function containsPolygonPoint(
    vertices: readonly Point[],
    point: Point,
  ): boolean
  ```

- **参数**

  - `vertices` 按轮廓顺序排列的顶点。
  - `point` 查询位置。

- **详细信息**

  首尾自动闭合，边界计入内部，少于三个顶点时返回 `false`。

- **示例**

  ```ts
  import { containsPolygonPoint } from 'one-touch/math'
  containsPolygonPoint(
    [
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 0, y: 4 },
    ],
    { x: 1, y: 1 },
  )
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/shapes.ts)

## Point {#point}

表示二维坐标系中的一个位置。

- **导入** `one-touch`、`one-touch/core`、`one-touch/math`、`@one-touch/core`、`@one-touch/math`

- **类型**

  ```ts
  interface Point {
    readonly x: number
    readonly y: number
  }
  ```

- **详细信息**

  参与同一次计算的点应使用相同的原点和单位。

- **成员**

  - `x` 水平坐标，向右增大。
  - `y` 垂直坐标，向下增大。

- **示例**

  ```ts
  import type { Point } from 'one-touch'

  const origin: Point = { x: 0, y: 0 }
  ```

- **相关链接**

  [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/types.ts)
