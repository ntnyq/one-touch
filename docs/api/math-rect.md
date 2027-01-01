---
outline: 2
pageClass: api-detail
---

# Rectangles {#overview}

## getBoundingRect() {#get-bounding-rect}

Enclose a point collection.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

  ```ts
  function getBoundingRect(points: readonly Point[]): Rect | undefined
  ```

- **Parameters**

  - `points` — Positions in one coordinate space.

- **Returns**

  Smallest enclosing rectangle or undefined for no points.

- **Example**

  ```ts
  import { getBoundingRect } from 'one-touch/math'
  getBoundingRect([
    { x: 1, y: 2 },
    { x: 4, y: 6 },
  ]) // {x:1,y:2,width:3,height:4}
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Rect](./math-rect.md#rect) · [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/rect.ts)

## getUnionRect() {#get-union-rect}

Enclose both rectangles.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

  ```ts
  function getUnionRect(a: Rect, b: Rect): Rect
  ```

- **Parameters**

  - `a` — First rectangle.
  - `b` — Second rectangle.

- **Returns**

  Smallest enclosing rectangle.

- **Example**

  ```ts
  import { getUnionRect } from 'one-touch/math'
  const box = { x: 0, y: 0, width: 2, height: 2 }
  getUnionRect(box, { ...box, x: 3 }).width // 5
  ```

- **See also**

  [Rect](./math-rect.md#rect) · [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/rect.ts)

## getIntersectionRect() {#get-intersection-rect}

Find the overlapping region.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

  ```ts
  function getIntersectionRect(a: Rect, b: Rect): Rect | undefined
  ```

- **Parameters**

  - `a` — First rectangle.
  - `b` — Second rectangle.

- **Returns**

  Shared rectangle or undefined for zero area.

- **Example**

  ```ts
  import { getIntersectionRect } from 'one-touch/math'
  const box = { x: 0, y: 0, width: 2, height: 2 }
  getIntersectionRect(box, { ...box, x: 1 })?.width // 1
  ```

- **See also**

  [Rect](./math-rect.md#rect) · [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/rect.ts)

## intersectsRect() {#intersects-rect}

Test for positive overlap.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

  ```ts
  function intersectsRect(a: Rect, b: Rect): boolean
  ```

- **Parameters**

  - `a` — First rectangle.
  - `b` — Second rectangle.

- **Returns**

  False for touching edges or zero extents.

- **Example**

  ```ts
  import { intersectsRect } from 'one-touch/math'
  const box = { x: 0, y: 0, width: 2, height: 2 }
  intersectsRect(box, { ...box, x: 2 }) // false
  ```

- **See also**

  [Rect](./math-rect.md#rect) · [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/rect.ts)

## containsPoint() {#contains-point}

Test a point against all four inclusive edges.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

  ```ts
  function containsPoint(rect: Rect, point: Point): boolean
  ```

- **Parameters**

  - `rect` — Target in the same coordinates as the point.
  - `point` — Position to test.

- **Returns**

  Whether the target contains the position.

- **Example**

  ```ts
  import { containsPoint } from 'one-touch/math'
  containsPoint({ x: 0, y: 0, width: 10, height: 10 }, { x: 5, y: 0 }) // true
  ```

- **See also**

  [Rect](./math-rect.md#rect) · [Point](./math-geometry.md#point) · [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/rect.ts)

## getIntersectionArea() {#get-intersection-area}

Measure the shared area of two rectangles.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

  ```ts
  function getIntersectionArea(a: Rect, b: Rect): number
  ```

- **Parameters**

  - `a` — First rectangle.
  - `b` — Second rectangle.

- **Returns**

  Zero for disjoint rectangles or touching edges.

- **Example**

  ```ts
  import { getIntersectionArea } from 'one-touch/math'
  const box = { x: 0, y: 0, width: 10, height: 10 }
  getIntersectionArea(box, { ...box, x: 5 }) // 50
  ```

- **See also**

  [Rect](./math-rect.md#rect) · [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/rect.ts)

## Rect {#rect}

Axis-aligned rectangle with a top-left origin and nonnegative extents.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

  ```ts
  interface Rect extends Point {
    readonly width: number
    readonly height: number
  }
  ```

- **Members**

  - `width` Horizontal extent.
  - `height` Vertical extent.

- **Example**

  ```ts
  import type { Rect } from 'one-touch/math'

  const bounds: Rect = { x: 0, y: 0, width: 200, height: 120 }
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/rect.ts)
