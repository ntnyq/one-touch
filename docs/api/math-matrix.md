---
outline: 2
pageClass: api-detail
---

# Affine transforms {#overview}

## composeTransform() {#compose-transform}

Apply a screen-space similarity transform after an existing matrix.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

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

- **Parameters**

  - `matrix` — Accumulated mapping from original to screen coordinates.
  - `from` — Previous contact center.
  - `to` — Current contact center.
  - `change` — Incremental transform for this frame.

- **Returns**

  A matrix that moves the previous pivot to the current center.

- **Example**

  ```ts
  import { composeTransform } from 'one-touch/math'
  const pivot = { x: 10, y: 0 }
  composeTransform([1, 0, 0, 1, 0, 0], pivot, pivot, {
    deltaScale: 2,
    deltaRotation: 0,
  }) // [2, 0, 0, 2, -10, 0]
  ```

- **See also**

  [Matrix](./math-matrix.md#matrix) · [Point](./math-geometry.md#point) · [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/core.ts)

## createCanvasMapper() {#create-canvas-mapper}

Capture a viewport-to-scene mapping for a Canvas or WebGL surface.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

  ```ts
  function createCanvasMapper(options?: {
    left?: number
    top?: number
    pixelRatio?: number
    matrix?: Matrix
  }): (point: Point) => Point
  ```

- **Parameters**

  - `options` — CSS offsets (default zero), positive backing pixels per CSS pixel (default one) and the scene-to-backing affine matrix (default identity).

- **Returns**

  A point mapper for gesture options.

- **Example**

  ```ts
  import { createCanvasMapper } from 'one-touch/math'
  const map = createCanvasMapper({ left: 10, pixelRatio: 2 })
  map({ x: 15, y: 3 }) // { x: 10, y: 6 }
  ```

- **See also**

  [Matrix](./math-matrix.md#matrix) · [Point](./math-geometry.md#point) · [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/canvas.ts)

## multiplyMatrix() {#multiply-matrix}

Compose two affine mappings.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

  ```ts
  function multiplyMatrix(left: Matrix, right: Matrix): Matrix
  ```

- **Parameters**

  - `left` — Mapping applied last.
  - `right` — Mapping applied first.

- **Returns**

  The product left × right.

- **Example**

  ```ts
  import { multiplyMatrix } from 'one-touch/math'
  multiplyMatrix([2, 0, 0, 2, 0, 0], [1, 0, 0, 1, 3, 4]) // [2,0,0,2,6,8]
  ```

- **See also**

  [Matrix](./math-matrix.md#matrix) · [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/matrix.ts)

## invertMatrix() {#invert-matrix}

Reverse an affine mapping. Singular or non-finite inverses throw RangeError.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

  ```ts
  function invertMatrix(matrix: Matrix): Matrix
  ```

- **Parameters**

  - `matrix` — Forward mapping.

- **Returns**

  Inverse coefficients.

- **Example**

  ```ts
  import { invertMatrix } from 'one-touch/math'
  invertMatrix([1, 0, 0, 1, 3, 4]) // [1,0,0,1,-3,-4]
  ```

- **See also**

  [Matrix](./math-matrix.md#matrix) · [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/matrix.ts)

## transformPoint() {#transform-point}

Apply an affine mapping.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

  ```ts
  function transformPoint(matrix: Matrix, point: Point): Point
  ```

- **Parameters**

  - `matrix` — Canvas coefficients.
  - `point` — Source coordinates.

- **Returns**

  Mapped point.

- **Example**

  ```ts
  import { transformPoint } from 'one-touch/math'
  transformPoint([2, 0, 0, 2, 3, 4], { x: 1, y: 2 }) // {x:5,y:8}
  ```

- **See also**

  [Matrix](./math-matrix.md#matrix) · [Point](./math-geometry.md#point) · [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/matrix.ts)

## transformRect() {#transform-rect}

Map all four corners of a rectangle.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

  ```ts
  function transformRect(matrix: Matrix, rect: Rect): Rect
  ```

- **Parameters**

  - `matrix` — Affine mapping.
  - `rect` — Source bounds.

- **Returns**

  Axis-aligned bounds in destination coordinates.

- **Example**

  ```ts
  import { transformRect } from 'one-touch/math'
  transformRect([0, 1, -1, 0, 0, 0], { x: 0, y: 0, width: 3, height: 2 }) // {x:-2,y:0,width:2,height:3}
  ```

- **See also**

  [Matrix](./math-matrix.md#matrix) · [Rect](./math-rect.md#rect) · [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/matrix.ts)

## Matrix {#matrix}

Canvas and CSS affine coefficients in [a, b, c, d, e, f] order.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

  ```ts
  type Matrix = readonly [number, number, number, number, number, number]
  ```

- **Example**

  ```ts
  import type { Matrix } from 'one-touch/math'

  const translate: Matrix = [1, 0, 0, 1, 12, 24]
  ```

- **See also**

  [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/types.ts)
