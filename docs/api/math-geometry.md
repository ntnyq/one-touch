---
outline: 2
pageClass: api-detail
---

# Geometry {#overview}

## getDistance() {#get-distance}

Compute the Euclidean distance between two points.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

  ```ts
  function getDistance(a: Point, b: Point): number

  interface Point {
    readonly x: number
    readonly y: number
  }
  ```

- **Parameters**

  Use the same coordinate system for the start point `a` and end point `b`.

- **Returns**

  The straight-line distance in input units. Identical points return `0`.

- **Details**

  Measure the gap between two fingers or the displacement of a drag. For displacement, compare the initial and current positions. For total travel, sum the distances between successive samples.

- **Example**

  ```ts
  import { getDistance } from 'one-touch/math'

  const start = { x: 0, y: 0 }
  const end = { x: 3, y: 4 }

  getDistance(start, end) // 5
  ```

- **See also**

  [Math utilities](../packages/math.md) · [GestureFrame](./core.md#gesture-frame) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/core.ts)

## getAngle() {#get-angle}

Compute the angle from the positive horizontal axis in screen coordinates.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

  ```ts
  function getAngle(a: Point, b: Point): number
  ```

- **Parameters**

  - `a` — Start point.
  - `b` — End point.

- **Returns**

  Clockwise degrees from -180 to 180, or zero for coincident points.

- **Example**

  ```ts
  import { getAngle } from 'one-touch/math'
  getAngle({ x: 0, y: 0 }, { x: 0, y: 1 }) // 90
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/core.ts)

## getCenter() {#get-center}

Compute the arithmetic mean of contact positions.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

  ```ts
  function getCenter(points: readonly Point[]): Point | undefined
  ```

- **Parameters**

  - `points` — Points in one coordinate system.

- **Returns**

  The center or undefined for an empty collection.

- **Example**

  ```ts
  import { getCenter } from 'one-touch/math'
  getCenter([
    { x: 1, y: 2 },
    { x: 3, y: 4 },
  ]) // { x: 2, y: 3 }
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/core.ts)

## getClosestPointOnSegment() {#get-closest-point-on-segment}

Clamp an orthogonal projection to a finite segment.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

  ```ts
  function getClosestPointOnSegment(a: Point, b: Point, point: Point): Point
  ```

- **Parameters**

  - `a` — Segment start.
  - `b` — Segment end.
  - `point` — Query position.

- **Returns**

  Nearest position, including coincident endpoints.

- **Example**

  ```ts
  import { getClosestPointOnSegment } from 'one-touch/math'
  getClosestPointOnSegment({ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 2, y: 3 }) // {x:2,y:0}
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/shapes.ts)

## containsCirclePoint() {#contains-circle-point}

Check a closed disk.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

  ```ts
  function containsCirclePoint(
    center: Point,
    radius: number,
    point: Point,
  ): boolean
  ```

- **Parameters**

  - `center` — Circle center.
  - `radius` — Finite nonnegative radius.
  - `point` — Query position.

- **Returns**

  Whether the point is inside or on the circle.

- **Example**

  ```ts
  import { containsCirclePoint } from 'one-touch/math'
  containsCirclePoint({ x: 0, y: 0 }, 5, { x: 3, y: 4 }) // true
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/shapes.ts)

## containsPolygonPoint() {#contains-polygon-point}

Apply the even-odd rule to an implicitly closed polygon.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

  ```ts
  function containsPolygonPoint(
    vertices: readonly Point[],
    point: Point,
  ): boolean
  ```

- **Parameters**

  - `vertices` — Ordered corners.
  - `point` — Query position.

- **Returns**

  Boundary-inclusive membership, false below three vertices.

- **Example**

  ```ts
  import { containsPolygonPoint } from 'one-touch/math'
  containsPolygonPoint(
    [
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 0, y: 4 },
    ],
    { x: 1, y: 1 },
  ) // true
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/shapes.ts)

## Point {#point}

A position in a shared two-dimensional coordinate system.

- **Import** `one-touch`, `one-touch/core`, `one-touch/math`, `@one-touch/core`, `@one-touch/math`

- **Type**

  ```ts
  interface Point {
    readonly x: number
    readonly y: number
  }
  ```

- **Members**

  - `x` Horizontal coordinate increasing to the right.
  - `y` Vertical coordinate increasing downwards.

- **Example**

  ```ts
  import type { Point } from 'one-touch'

  const origin: Point = { x: 0, y: 0 }
  ```

- **See also**

  [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/types.ts)
