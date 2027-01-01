---
outline: 2
pageClass: api-detail
---

# Position & size constraints {#overview}

## composeConstraints() {#compose-constraints}

Apply constraints from left to right.

- **Import** `one-touch/constraints`, `@one-touch/constraints`

- **Type**

  ```ts
  function composeConstraints<T>(...constraints: Constraint<T>[]): Constraint<T>
  ```

- **Parameters**

  - `constraints` — Ordered transforms of one value type.

- **Returns**

  The identity for an empty list.

- **Example**

  ```ts
  import { composeConstraints, restrictAxis } from 'one-touch/constraints'
  composeConstraints(restrictAxis('x'))({ x: 2, y: 3 }) // {x:2,y:0}
  ```

- **See also**

  [Constraint](./constraints.md#constraint) · [Package guide](../packages/constraints.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/core.ts)

## restrictSize() {#restrict-size}

Clamp dimensions using width as the driver when a ratio is supplied.

- **Import** `one-touch/constraints`, `@one-touch/constraints`

- **Type**

  ```ts
  function restrictSize(options?: SizeOptions): Constraint<Size>
  ```

- **Parameters**

  - `options` — Compatible size limits and optional positive ratio.

- **Returns**

  A size constraint that accepts negative drag extents.

- **Example**

  ```ts
  import { restrictSize } from 'one-touch/constraints'
  restrictSize({ aspectRatio: 2 })({ width: 8, height: 1 }) // {width:8,height:4}
  ```

- **See also**

  [SizeOptions](./constraints.md#size-options) · [Constraint](./constraints.md#constraint) · [Size](./constraints.md#size) · [Package guide](../packages/constraints.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/core.ts)

## restrictAxis() {#restrict-axis}

Lock the perpendicular coordinate.

- **Import** `one-touch/constraints`, `@one-touch/constraints`

- **Type**

  ```ts
  function restrictAxis(axis: Axis, origin?: Point): Constraint<Point>
  ```

- **Parameters**

  - `axis` — Free coordinate.
  - `origin` — Point on the axis, defaulting to the origin.

- **Returns**

  An axis projection.

- **Example**

  ```ts
  import { restrictAxis } from 'one-touch/constraints'
  restrictAxis('x')({ x: 2, y: 3 }) // {x:2,y:0}
  ```

- **See also**

  [Axis](./constraints.md#axis) · [Point](./math-geometry.md#point) · [Constraint](./constraints.md#constraint) · [Package guide](../packages/constraints.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/region.ts)

## restrictBounds() {#restrict-bounds}

Keep positions inside a rectangle including its edges.

- **Import** `one-touch/constraints`, `@one-touch/constraints`

- **Type**

  ```ts
  function restrictBounds(bounds: Rect): Constraint<Point>
  ```

- **Parameters**

  - `bounds` — Finite rectangle with nonnegative extents.

- **Returns**

  A point constraint.

- **Example**

  ```ts
  import { restrictBounds } from 'one-touch/constraints'
  restrictBounds({ x: 0, y: 0, width: 2, height: 2 })({ x: 3, y: 1 }) // {x:2,y:1}
  ```

- **See also**

  [Rect](./math-rect.md#rect) · [Constraint](./constraints.md#constraint) · [Point](./math-geometry.md#point) · [Package guide](../packages/constraints.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/region.ts)

## restrictCircle() {#restrict-circle}

Keep positions inside a closed disk.

- **Import** `one-touch/constraints`, `@one-touch/constraints`

- **Type**

  ```ts
  function restrictCircle(center: Point, radius: number): Constraint<Point>
  ```

- **Parameters**

  - `center` — Disk center.
  - `radius` — Nonnegative radius.

- **Returns**

  A radial constraint.

- **Example**

  ```ts
  import { restrictCircle } from 'one-touch/constraints'
  restrictCircle({ x: 0, y: 0 }, 2)({ x: 3, y: 0 }) // {x:2,y:0}
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Constraint](./constraints.md#constraint) · [Package guide](../packages/constraints.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/region.ts)

## restrictCircumference() {#restrict-circumference}

Project onto the circumference, choosing the rightmost point at the center.

- **Import** `one-touch/constraints`, `@one-touch/constraints`

- **Type**

  ```ts
  function restrictCircumference(
    center: Point,
    radius: number,
  ): Constraint<Point>
  ```

- **Parameters**

  - `center` — Circle center.
  - `radius` — Nonnegative radius.

- **Returns**

  A radial projection.

- **Example**

  ```ts
  import { restrictCircumference } from 'one-touch/constraints'
  restrictCircumference({ x: 0, y: 0 }, 2)({ x: 1, y: 0 }) // {x:2,y:0}
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Constraint](./constraints.md#constraint) · [Package guide](../packages/constraints.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/region.ts)

## restrictLine() {#restrict-line}

Project onto an infinite line.

- **Import** `one-touch/constraints`, `@one-touch/constraints`

- **Type**

  ```ts
  function restrictLine(angle: number, origin?: Point): Constraint<Point>
  ```

- **Parameters**

  - `angle` — Clockwise degrees from positive x in screen coordinates.
  - `origin` — Point on the line, defaulting to the origin.

- **Returns**

  An orthogonal projection.

- **Example**

  ```ts
  import { restrictLine } from 'one-touch/constraints'
  restrictLine(0)({ x: 3, y: 1 }) // {x:3,y:0}
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Constraint](./constraints.md#constraint) · [Package guide](../packages/constraints.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/region.ts)

## restrictPath() {#restrict-path}

Project onto the nearest segment in traversal order.

- **Import** `one-touch/constraints`, `@one-touch/constraints`

- **Type**

  ```ts
  function restrictPath(points: readonly Point[]): Constraint<Point>
  ```

- **Parameters**

  - `points` — At least one vertex.

- **Returns**

  A projection including both endpoints.

- **Example**

  ```ts
  import { restrictPath } from 'one-touch/constraints'
  restrictPath([{ x: 1, y: 0 }])({ x: 3, y: 1 }) // {x:1,y:0}
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Constraint](./constraints.md#constraint) · [Package guide](../packages/constraints.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/region.ts)

## restrictPolygon() {#restrict-polygon}

Keep interior points and project exterior points to the closest edge.

- **Import** `one-touch/constraints`, `@one-touch/constraints`

- **Type**

  ```ts
  function restrictPolygon(points: readonly Point[]): Constraint<Point>
  ```

- **Parameters**

  - `points` — At least three vertices, closed implicitly using even-odd fill.

- **Returns**

  A polygon constraint.

- **Example**

  ```ts
  import { restrictPolygon } from 'one-touch/constraints'
  restrictPolygon([
    { x: 0, y: 0 },
    { x: 4, y: 0 },
    { x: 0, y: 4 },
  ])({ x: 1, y: 1 }) // {x:1,y:1}
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Constraint](./constraints.md#constraint) · [Package guide](../packages/constraints.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/region.ts)

## Constraint {#constraint}

Transform a value without mutating the input.

- **Import** `one-touch/constraints`, `@one-touch/constraints`

- **Type**

  ```ts
  type Constraint<T> = (value: T) => T
  ```

- **Example**

  ```ts
  import type { Constraint } from 'one-touch/constraints'

  const positive: Constraint<number> = value => Math.max(0, value)
  ```

- **See also**

  [Package guide](../packages/constraints.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/types.ts)

## Axis {#axis}

Coordinate allowed to move freely.

- **Import** `one-touch/constraints`, `@one-touch/constraints`

- **Type**

  ```ts
  type Axis = 'x' | 'y'
  ```

- **Example**

  ```ts
  import type { Axis } from 'one-touch/constraints'

  const horizontal: Axis = 'x'
  ```

- **See also**

  [Package guide](../packages/constraints.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/types.ts)

## Size {#size}

Dimensions in local units.

- **Import** `one-touch/constraints`, `@one-touch/constraints`

- **Type**

  ```ts
  type Size = Pick<Rect, 'width' | 'height'>
  ```

- **Example**

  ```ts
  import type { Size } from 'one-touch/constraints'

  const size: Size = { width: 320, height: 180 }
  ```

- **See also**

  [Rect](./math-rect.md#rect) · [Package guide](../packages/constraints.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/types.ts)

## SizeOptions {#size-options}

Independent dimension limits or a width-driven aspect ratio.

- **Import** `one-touch/constraints`, `@one-touch/constraints`

- **Type**

  ```ts
  interface SizeOptions {
    minSize?: Partial<Size>
    maxSize?: Partial<Size>
    aspectRatio?: number
  }
  ```

- **Members**

  - `minSize` Inclusive minima.
  - `maxSize` Inclusive maxima.
  - `aspectRatio` Positive width divided by height. Omit for independent limits.

- **Example**

  ```ts
  import type { SizeOptions } from 'one-touch/constraints'

  const options: SizeOptions = { aspectRatio: 16 / 9 }
  ```

- **See also**

  [Size](./constraints.md#size) · [Package guide](../packages/constraints.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/types.ts)
