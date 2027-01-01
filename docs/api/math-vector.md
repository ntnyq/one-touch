---
outline: 2
pageClass: api-detail
---

# Vectors {#overview}

## add() {#add}

Compute the sum of two vectors.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

  ```ts
  function add(
    a: Point,
    b: Point,
  ): {
    x: number
    y: number
  }
  ```

- **Parameters**

  - `a` — First vector.
  - `b` — Second vector.

- **Returns**

  The sum.

- **Example**

  ```ts
  import { add } from 'one-touch/math'
  add({ x: 1, y: 2 }, { x: 3, y: 4 }) // {x:4,y:6}
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/vector.ts)

## subtract() {#subtract}

Compute the difference of two vectors.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

  ```ts
  function subtract(
    a: Point,
    b: Point,
  ): {
    x: number
    y: number
  }
  ```

- **Parameters**

  - `a` — First vector.
  - `b` — Second vector.

- **Returns**

  The difference.

- **Example**

  ```ts
  import { subtract } from 'one-touch/math'
  subtract({ x: 1, y: 2 }, { x: 3, y: 4 }) // {x:-2,y:-2}
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/vector.ts)

## multiply() {#multiply}

Scale both components.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

  ```ts
  function multiply(
    vector: Point,
    scalar: number,
  ): {
    x: number
    y: number
  }
  ```

- **Parameters**

  - `vector` — Input vector.
  - `scalar` — Signed scale factor.

- **Returns**

  Scaled vector.

- **Example**

  ```ts
  import { multiply } from 'one-touch/math'
  multiply({ x: 1, y: 2 }, 3) // {x:3,y:6}
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/vector.ts)

## normalize() {#normalize}

Preserve direction and remove magnitude.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

  ```ts
  function normalize(vector: Point): {
    x: number
    y: number
  }
  ```

- **Parameters**

  - `vector` — Input vector.

- **Returns**

  A unit vector or zero for zero length.

- **Example**

  ```ts
  import { normalize } from 'one-touch/math'
  normalize({ x: 3, y: 4 }) // {x:0.6,y:0.8}
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/vector.ts)

## dot() {#dot}

Compute the dot product of two vectors.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

  ```ts
  function dot(a: Point, b: Point): number
  ```

- **Parameters**

  - `a` — First vector.
  - `b` — Second vector.

- **Returns**

  The dot product.

- **Example**

  ```ts
  import { dot } from 'one-touch/math'
  dot({ x: 1, y: 2 }, { x: 3, y: 4 }) // 11
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/vector.ts)

## cross() {#cross}

Compute the signed planar cross product of two vectors.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

  ```ts
  function cross(a: Point, b: Point): number
  ```

- **Parameters**

  - `a` — First vector.
  - `b` — Second vector.

- **Returns**

  The signed planar cross product.

- **Example**

  ```ts
  import { cross } from 'one-touch/math'
  cross({ x: 1, y: 2 }, { x: 3, y: 4 }) // -2
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/vector.ts)
