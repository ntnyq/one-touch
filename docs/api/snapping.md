---
outline: 2
pageClass: api-detail
---

# Snapping {#overview}

## snapToGrid() {#snap-to-grid}

Round each coordinate independently relative to zero.

- **Import** `one-touch/constraints`, `@one-touch/constraints`

- **Type**

  ```ts
  function snapToGrid(grid: Partial<Point>): Constraint<Point>
  ```

- **Parameters**

  - `grid` — Nonnegative spacing. Zero or omitted disables that axis.

- **Returns**

  A grid projection.

- **Example**

  ```ts
  import { snapToGrid } from 'one-touch/constraints'
  snapToGrid({ x: 5 })({ x: 4, y: 3 }) // {x:5,y:3}
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Constraint](./constraints.md#constraint) · [Package guide](../packages/constraints.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/snap.ts)

## snapToAngles() {#snap-to-angles}

Snap a continuous angle while retaining completed turns.

- **Import** `one-touch/constraints`, `@one-touch/constraints`

- **Type**

  ```ts
  function snapToAngles(
    angles: readonly number[],
    tolerance: number,
  ): Constraint<number>
  ```

- **Parameters**

  - `angles` — Target orientations in degrees.
  - `tolerance` — Inclusive correction from 0 to 180 degrees.

- **Returns**

  An angle constraint.

- **Example**

  ```ts
  import { snapToAngles } from 'one-touch/constraints'
  snapToAngles([90], 5)(448) // 450
  ```

- **See also**

  [Constraint](./constraints.md#constraint) · [Package guide](../packages/constraints.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/snap.ts)

## snapToAnchors() {#snap-to-anchors}

Select the first closest anchor within reach.

- **Import** `one-touch/constraints`, `@one-touch/constraints`

- **Type**

  ```ts
  function snapToAnchors(
    anchors: readonly Point[],
    tolerance: number,
  ): Constraint<Point>
  ```

- **Parameters**

  - `anchors` — Nonempty list of targets.
  - `tolerance` — Inclusive distance in local units.

- **Returns**

  A point constraint.

- **Example**

  ```ts
  import { snapToAnchors } from 'one-touch/constraints'
  snapToAnchors([{ x: 1, y: 2 }], 2)({ x: 2, y: 2 }) // {x:1,y:2}
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Constraint](./constraints.md#constraint) · [Package guide](../packages/constraints.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/snap.ts)

## snapToGuides() {#snap-to-guides}

Align each coordinate independently to its nearest guide.

- **Import** `one-touch/constraints`, `@one-touch/constraints`

- **Type**

  ```ts
  function snapToGuides(
    guides: {
      x?: readonly number[]
      y?: readonly number[]
    },
    tolerance: number,
  ): Constraint<Point>
  ```

- **Parameters**

  - `guides` — Vertical x and horizontal y positions.
  - `tolerance` — Inclusive distance in local units.

- **Returns**

  A guide constraint.

- **Example**

  ```ts
  import { snapToGuides } from 'one-touch/constraints'
  snapToGuides({ y: [5] }, 1)({ x: 2, y: 4 }) // {x:2,y:5}
  ```

- **See also**

  [Constraint](./constraints.md#constraint) · [Point](./math-geometry.md#point) · [Package guide](../packages/constraints.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/constraints/src/snap.ts)
