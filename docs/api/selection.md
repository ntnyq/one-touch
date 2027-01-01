---
outline: 2
pageClass: api-detail
---

# Selection & alignment {#overview}

## createSelection() {#create-selection}

Select items using a marquee dragged in any direction.

- **Import** `one-touch/interactions`, `@one-touch/interactions`

- **Type**

  ```ts
  function createSelection(options?: SelectionOptions): <T extends Rect>(
    start: Point,
    end: Point,
    items: readonly T[],
  ) => {
    rect: Rect
    selected: T[]
  }
  ```

- **Parameters**

  - `options` — Require full containment or positive intersection.

- **Returns**

  A calculator preserving item identity and input order.

- **Example**

  ```ts
  import { createSelection } from 'one-touch/interactions'
  const box = { x: 1, y: 1, width: 2, height: 2 }
  createSelection()({ x: 5, y: 5 }, { x: 0, y: 0 }, [box]).selected.length // 1
  ```

- **See also**

  [SelectionOptions](./selection.md#selection-options) · [Rect](./math-rect.md#rect) · [Point](./math-geometry.md#point) · [Package guide](../packages/interactions.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/selection.ts)

## createLasso() {#create-lasso}

Select items by center in a closed freehand outline.

- **Import** `one-touch/interactions`, `@one-touch/interactions`

- **Type**

  ```ts
  function createLasso(
    vertices: readonly Point[],
  ): <T extends Rect>(items: readonly T[]) => T[]
  ```

- **Parameters**

  - `vertices` — Finite path points, copied on creation.

- **Returns**

  A filter preserving input order and item identity.

- **Example**

  ```ts
  import { createLasso } from 'one-touch/interactions'
  const box = { x: 0, y: 0, width: 2, height: 2 }
  createLasso([box, { x: 4, y: 0 }, { x: 0, y: 4 }])([box]).length // 1
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Rect](./math-rect.md#rect) · [Package guide](../packages/interactions.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/group.ts)

## createAlignment() {#create-alignment}

Snap a moving rectangle to neighboring edges and centers.

- **Import** `one-touch/interactions`, `@one-touch/interactions`

- **Type**

  ```ts
  function createAlignment(options?: AlignmentOptions): (
    rect: Rect,
    targets: readonly Rect[],
  ) => {
    rect: {
      width: number
      height: number
      x: number
      y: number
    }
    delta: {
      x: number
      y: number
    }
    guides: {
      x: number | undefined
      y: number | undefined
    }
  }
  ```

- **Parameters**

  - `options` — Per-axis snap tolerance.

- **Returns**

  A calculator reporting the adjusted rectangle, displacement and guide coordinates.

- **Example**

  ```ts
  import { createAlignment } from 'one-touch/interactions'
  const box = { x: 0, y: 0, width: 10, height: 10 }
  createAlignment()(box, [{ ...box, x: 12 }]).rect.x // 2
  ```

- **See also**

  [AlignmentOptions](./selection.md#alignment-options) · [Rect](./math-rect.md#rect) · [Package guide](../packages/interactions.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/alignment.ts)

## SelectionOptions {#selection-options}

Marquee hit testing.

- **Import** `one-touch/interactions`, `@one-touch/interactions`

- **Type**

  ```ts
  interface SelectionOptions {
    readonly contain?: boolean
  }
  ```

- **Members**

  - `contain` Require complete containment including the boundary.

- **Example**

  ```ts
  import type { SelectionOptions } from 'one-touch/interactions'

  const options: SelectionOptions = { contain: true }
  ```

- **See also**

  [Package guide](../packages/interactions.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/types.ts)

## AlignmentOptions {#alignment-options}

Magnetic alignment of edges and centers.

- **Import** `one-touch/interactions`, `@one-touch/interactions`

- **Type**

  ```ts
  interface AlignmentOptions {
    readonly tolerance?: number
  }
  ```

- **Members**

  - `tolerance` Inclusive maximum displacement per axis in local units.

- **Example**

  ```ts
  import type { AlignmentOptions } from 'one-touch/interactions'

  const options: AlignmentOptions = { tolerance: 6 }
  ```

- **See also**

  [Package guide](../packages/interactions.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/types.ts)
