---
outline: 2
pageClass: api-detail
---

# Paths {#overview}

## getPathLength() {#get-path-length}

Measure an open polyline.

- **Import** `one-touch/path`, `@one-touch/path`

- **Type**

  ```ts
  function getPathLength(points: readonly Point[]): number
  ```

- **Parameters**

  - `points` — Ordered polyline vertices.

- **Returns**

  Total segment length, zero for an empty path.

- **Example**

  ```ts
  import { getPathLength } from '@one-touch/path'
  const points = [
    { x: 0, y: 0 },
    { x: 3, y: 0 },
    { x: 3, y: 3 },
  ]
  getPathLength(points) // 6
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Package guide](../packages/path.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/path/src/geometry.ts)

## getPathBounds() {#get-path-bounds}

Enclose all vertices.

- **Import** `one-touch/path`, `@one-touch/path`

- **Type**

  ```ts
  function getPathBounds(
    points: readonly Point[],
  ): import('@one-touch/math').Rect | undefined
  ```

- **Parameters**

  - `points` — Ordered polyline vertices.

- **Returns**

  Enclosing rectangle or undefined for empty input.

- **Example**

  ```ts
  import { getPathBounds } from '@one-touch/path'
  const points = [
    { x: 0, y: 0 },
    { x: 3, y: 0 },
    { x: 3, y: 3 },
  ]
  getPathBounds(points) // { x: 0, y: 0, width: 3, height: 3 }
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Rect](./math-rect.md#rect) · [Package guide](../packages/path.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/path/src/geometry.ts)

## getPathDirection() {#get-path-direction}

Measure net displacement direction.

- **Import** `one-touch/path`, `@one-touch/path`

- **Type**

  ```ts
  function getPathDirection(points: readonly Point[]): number | undefined
  ```

- **Parameters**

  - `points` — Ordered polyline vertices.

- **Returns**

  Screen angle in degrees from first to last, zero for coincident endpoints or undefined below two vertices.

- **Example**

  ```ts
  import { getPathDirection } from '@one-touch/path'
  const points = [
    { x: 0, y: 0 },
    { x: 3, y: 0 },
    { x: 3, y: 3 },
  ]
  getPathDirection(points) // 45
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Package guide](../packages/path.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/path/src/geometry.ts)

## isClosedPath() {#is-closed-path}

Compare the first and last positions.

- **Import** `one-touch/path`, `@one-touch/path`

- **Type**

  ```ts
  function isClosedPath(points: readonly Point[], tolerance?: number): boolean
  ```

- **Parameters**

  - `points` — Ordered polyline vertices.
  - `tolerance` — Inclusive endpoint distance, default zero.

- **Returns**

  Whether at least three vertices have endpoints within tolerance.

- **Example**

  ```ts
  import { isClosedPath } from '@one-touch/path'
  const points = [
    { x: 0, y: 0 },
    { x: 3, y: 0 },
    { x: 3, y: 3 },
  ]
  isClosedPath(points, 5) // true
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Package guide](../packages/path.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/path/src/geometry.ts)

## getSignedArea() {#get-signed-area}

Sum oriented triangle areas.

- **Import** `one-touch/path`, `@one-touch/path`

- **Type**

  ```ts
  function getSignedArea(points: readonly Point[]): number
  ```

- **Parameters**

  - `points` — Ordered polyline vertices.

- **Returns**

  Implicitly closed area, positive clockwise in screen coordinates.

- **Example**

  ```ts
  import { getSignedArea } from '@one-touch/path'
  const points = [
    { x: 0, y: 0 },
    { x: 3, y: 0 },
    { x: 3, y: 3 },
  ]
  getSignedArea(points) // 4.5
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Package guide](../packages/path.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/path/src/geometry.ts)

## getClosestPoint() {#get-closest-point}

Project onto each segment in traversal order.

- **Import** `one-touch/path`, `@one-touch/path`

- **Type**

  ```ts
  function getClosestPoint(
    points: readonly Point[],
    point: Point,
  ): Point | undefined
  ```

- **Parameters**

  - `points` — Ordered polyline vertices.
  - `point` — Position in path coordinates.

- **Returns**

  Nearest segment projection or undefined for empty input.

- **Example**

  ```ts
  import { getClosestPoint } from '@one-touch/path'
  const points = [
    { x: 0, y: 0 },
    { x: 3, y: 0 },
    { x: 3, y: 3 },
  ]
  getClosestPoint(points, { x: 1, y: 1 }) // { x: 1, y: 0 }
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Package guide](../packages/path.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/path/src/geometry.ts)

## getPointAtLength() {#get-point-at-length}

Walk the polyline by arc length.

- **Import** `one-touch/path`, `@one-touch/path`

- **Type**

  ```ts
  function getPointAtLength(
    points: readonly Point[],
    length: number,
  ): Point | undefined
  ```

- **Parameters**

  - `points` — Ordered polyline vertices.
  - `length` — Finite distance from the start.

- **Returns**

  Position clamped to the endpoints or undefined for empty input.

- **Example**

  ```ts
  import { getPointAtLength } from '@one-touch/path'
  const points = [
    { x: 0, y: 0 },
    { x: 3, y: 0 },
    { x: 3, y: 3 },
  ]
  getPointAtLength(points, 4) // { x: 3, y: 1 }
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Package guide](../packages/path.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/path/src/sampling.ts)

## resamplePath() {#resample-path}

Sample by cumulative distance.

- **Import** `one-touch/path`, `@one-touch/path`

- **Type**

  ```ts
  function resamplePath(points: readonly Point[], spacing: number): Point[]
  ```

- **Parameters**

  - `points` — Ordered polyline vertices.
  - `spacing` — Positive finite distance between samples.

- **Returns**

  Equally spaced positions including the final endpoint.

- **Example**

  ```ts
  import { resamplePath } from '@one-touch/path'
  const points = [
    { x: 0, y: 0 },
    { x: 3, y: 0 },
    { x: 3, y: 3 },
  ]
  resamplePath(points, 2) // 4 points
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Package guide](../packages/path.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/path/src/sampling.ts)

## smoothPath() {#smooth-path}

Reduce local jitter.

- **Import** `one-touch/path`, `@one-touch/path`

- **Type**

  ```ts
  function smoothPath(points: readonly Point[]): Point[]
  ```

- **Parameters**

  - `points` — Ordered polyline vertices.

- **Returns**

  One triangular smoothing pass with fixed endpoints.

- **Example**

  ```ts
  import { smoothPath } from '@one-touch/path'
  const points = [
    { x: 0, y: 0 },
    { x: 3, y: 0 },
    { x: 3, y: 3 },
  ]
  smoothPath(points) // middle point { x: 2.25, y: 0.75 }
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Package guide](../packages/path.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/path/src/sampling.ts)

## simplifyPath() {#simplify-path}

Discard redundant vertices.

- **Import** `one-touch/path`, `@one-touch/path`

- **Type**

  ```ts
  function simplifyPath(points: readonly Point[], tolerance: number): Point[]
  ```

- **Parameters**

  - `points` — Ordered polyline vertices.
  - `tolerance` — Maximum deviation from a retained segment.

- **Returns**

  Vertices retained by Ramer–Douglas–Peucker simplification.

- **Example**

  ```ts
  import { simplifyPath } from '@one-touch/path'
  const points = [
    { x: 0, y: 0 },
    { x: 3, y: 0 },
    { x: 3, y: 3 },
  ]
  simplifyPath(points, 3) // 2 endpoints
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Package guide](../packages/path.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/path/src/sampling.ts)
