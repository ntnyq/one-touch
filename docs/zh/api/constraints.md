---
outline: 2
pageClass: api-detail
---

# 位置与尺寸约束 {#overview}

## composeConstraints() {#compose-constraints}

从左到右依次应用约束。

- **导入** `one-touch/constraints`、`@one-touch/constraints`

- **类型**

  ```ts
  function composeConstraints<T>(...constraints: Constraint<T>[]): Constraint<T>
  ```

- **参数**

  - `constraints` 按执行顺序排列的同类型约束函数。

- **详细信息**

  每一步接收前一步的结果，空列表原样返回输入。

- **示例**

  ```ts
  import { composeConstraints, restrictAxis } from 'one-touch/constraints'
  composeConstraints(restrictAxis('x'))({ x: 2, y: 3 }) // {x:2,y:0}
  ```

- **相关链接**

  [Constraint](./constraints.md#constraint) · [包文档](../packages/constraints.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/core.ts)

## restrictSize() {#restrict-size}

限制宽高范围。

- **导入** `one-touch/constraints`、`@one-touch/constraints`

- **类型**

  ```ts
  function restrictSize(options?: SizeOptions): Constraint<Size>
  ```

- **参数**

  - `options` 相互兼容的尺寸上下限和可选的正宽高比。

- **详细信息**

  指定宽高比时由宽度推导高度，支持拖动产生的负尺寸。

- **示例**

  ```ts
  import { restrictSize } from 'one-touch/constraints'
  restrictSize({ aspectRatio: 2 })({ width: 8, height: 1 }) // {width:8,height:4}
  ```

- **相关链接**

  [SizeOptions](./constraints.md#size-options) · [Constraint](./constraints.md#constraint) · [Size](./constraints.md#size) · [包文档](../packages/constraints.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/core.ts)

## restrictAxis() {#restrict-axis}

限制点沿指定轴移动。

- **导入** `one-touch/constraints`、`@one-touch/constraints`

- **类型**

  ```ts
  function restrictAxis(axis: Axis, origin?: Point): Constraint<Point>
  ```

- **参数**

  - `axis` 允许移动的轴。
  - `origin` 轴上的基准点，默认为原点。

- **详细信息**

  固定垂直方向的坐标，保留允许移动轴上的分量。

- **示例**

  ```ts
  import { restrictAxis } from 'one-touch/constraints'
  restrictAxis('x')({ x: 2, y: 3 }) // {x:2,y:0}
  ```

- **相关链接**

  [Axis](./constraints.md#axis) · [Point](./math-geometry.md#point) · [Constraint](./constraints.md#constraint) · [包文档](../packages/constraints.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/region.ts)

## restrictBounds() {#restrict-bounds}

将位置限制在矩形内。

- **导入** `one-touch/constraints`、`@one-touch/constraints`

- **类型**

  ```ts
  function restrictBounds(bounds: Rect): Constraint<Point>
  ```

- **参数**

  - `bounds` 宽高非负且各分量有限的矩形。

- **详细信息**

  超界坐标收敛到最近边界，边上的位置保持不变。

- **示例**

  ```ts
  import { restrictBounds } from 'one-touch/constraints'
  restrictBounds({ x: 0, y: 0, width: 2, height: 2 })({ x: 3, y: 1 }) // {x:2,y:1}
  ```

- **相关链接**

  [Rect](./math-rect.md#rect) · [Constraint](./constraints.md#constraint) · [Point](./math-geometry.md#point) · [包文档](../packages/constraints.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/region.ts)

## restrictCircle() {#restrict-circle}

将点限制在闭圆盘内。

- **导入** `one-touch/constraints`、`@one-touch/constraints`

- **类型**

  ```ts
  function restrictCircle(center: Point, radius: number): Constraint<Point>
  ```

- **参数**

  - `center` 圆心。
  - `radius` 非负半径。

- **详细信息**

  圆外的点沿径向投影到圆周。

- **示例**

  ```ts
  import { restrictCircle } from 'one-touch/constraints'
  restrictCircle({ x: 0, y: 0 }, 2)({ x: 3, y: 0 }) // {x:2,y:0}
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [Constraint](./constraints.md#constraint) · [包文档](../packages/constraints.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/region.ts)

## restrictCircumference() {#restrict-circumference}

将点投影到圆周。

- **导入** `one-touch/constraints`、`@one-touch/constraints`

- **类型**

  ```ts
  function restrictCircumference(
    center: Point,
    radius: number,
  ): Constraint<Point>
  ```

- **参数**

  - `center` 圆心。
  - `radius` 非负半径。

- **详细信息**

  输入恰好位于圆心时选择圆周最右端。

- **示例**

  ```ts
  import { restrictCircumference } from 'one-touch/constraints'
  restrictCircumference({ x: 0, y: 0 }, 2)({ x: 1, y: 0 }) // {x:2,y:0}
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [Constraint](./constraints.md#constraint) · [包文档](../packages/constraints.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/region.ts)

## restrictLine() {#restrict-line}

将位置正交投影到无限延长的直线。

- **导入** `one-touch/constraints`、`@one-touch/constraints`

- **类型**

  ```ts
  function restrictLine(angle: number, origin?: Point): Constraint<Point>
  ```

- **参数**

  - `angle` 相对水平正轴的顺时针角度。
  - `origin` 直线上的一点，默认为原点。

- **详细信息**

  适合沿固定方向拖动。

- **示例**

  ```ts
  import { restrictLine } from 'one-touch/constraints'
  restrictLine(0)({ x: 3, y: 1 }) // {x:3,y:0}
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [Constraint](./constraints.md#constraint) · [包文档](../packages/constraints.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/region.ts)

## restrictPath() {#restrict-path}

将点投影到折线最近的线段上。

- **导入** `one-touch/constraints`、`@one-touch/constraints`

- **类型**

  ```ts
  function restrictPath(points: readonly Point[]): Constraint<Point>
  ```

- **参数**

  - `points` 至少包含一个顶点的路径。

- **详细信息**

  投影范围包含端点，按路径顺序检查线段。

- **示例**

  ```ts
  import { restrictPath } from 'one-touch/constraints'
  restrictPath([{ x: 1, y: 0 }])({ x: 3, y: 1 }) // {x:1,y:0}
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [Constraint](./constraints.md#constraint) · [包文档](../packages/constraints.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/region.ts)

## restrictPolygon() {#restrict-polygon}

将位置限制在多边形内。

- **导入** `one-touch/constraints`、`@one-touch/constraints`

- **类型**

  ```ts
  function restrictPolygon(points: readonly Point[]): Constraint<Point>
  ```

- **参数**

  - `points` 至少三个顶点，按奇偶规则隐式闭合。

- **详细信息**

  保留内部点，将外部点投影到最近边界。

- **示例**

  ```ts
  import { restrictPolygon } from 'one-touch/constraints'
  restrictPolygon([
    { x: 0, y: 0 },
    { x: 4, y: 0 },
    { x: 0, y: 4 },
  ])({ x: 1, y: 1 }) // {x:1,y:1}
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [Constraint](./constraints.md#constraint) · [包文档](../packages/constraints.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/region.ts)

## Constraint {#constraint}

定义保持输入类型的约束函数。

- **导入** `one-touch/constraints`、`@one-touch/constraints`

- **类型**

  ```ts
  type Constraint<T> = (value: T) => T
  ```

- **返回值**

  返回变换后的值并保留原始输入。

- **示例**

  ```ts
  import type { Constraint } from 'one-touch/constraints'

  const positive: Constraint<number> = value => Math.max(0, value)
  ```

- **相关链接**

  [包文档](../packages/constraints.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/types.ts)

## Axis {#axis}

指定允许自由移动的坐标轴。

- **导入** `one-touch/constraints`、`@one-touch/constraints`

- **类型**

  ```ts
  type Axis = 'x' | 'y'
  ```

- **详细信息**

  用于单轴拖动和方向投影。

- **示例**

  ```ts
  import type { Axis } from 'one-touch/constraints'

  const horizontal: Axis = 'x'
  ```

- **相关链接**

  [包文档](../packages/constraints.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/types.ts)

## Size {#size}

描述局部坐标系中的宽度和高度。

- **导入** `one-touch/constraints`、`@one-touch/constraints`

- **类型**

  ```ts
  type Size = Pick<Rect, 'width' | 'height'>
  ```

- **详细信息**

  可单独传递尺寸，无需指定位置。

- **示例**

  ```ts
  import type { Size } from 'one-touch/constraints'

  const size: Size = { width: 320, height: 180 }
  ```

- **相关链接**

  [Rect](./math-rect.md#rect) · [包文档](../packages/constraints.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/types.ts)

## SizeOptions {#size-options}

配置宽高限制与可选的宽高比。

- **导入** `one-touch/constraints`、`@one-touch/constraints`

- **类型**

  ```ts
  interface SizeOptions {
    minSize?: Partial<Size>
    maxSize?: Partial<Size>
    aspectRatio?: number
  }
  ```

- **详细信息**

  设定比例时使用宽度驱动尺寸计算。

- **成员**

  - `minSize` 宽高下限。
  - `maxSize` 宽高上限。
  - `aspectRatio` 宽度与高度之比。

- **示例**

  ```ts
  import type { SizeOptions } from 'one-touch/constraints'

  const options: SizeOptions = { aspectRatio: 16 / 9 }
  ```

- **相关链接**

  [Size](./constraints.md#size) · [包文档](../packages/constraints.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/types.ts)
