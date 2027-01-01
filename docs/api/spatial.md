---
outline: 2
pageClass: api-detail
---

# Spatial index {#overview}

## createSpatialIndex() {#create-spatial-index}

Index axis-aligned rectangles in a uniform grid.

- **Import** `one-touch/spatial`, `@one-touch/spatial`

- **Type**

  ```ts
  function createSpatialIndex<Id = string>(cellSize?: number): SpatialIndex<Id>
  ```

- **Parameters**

  - `cellSize` — Positive finite grid spacing in scene units.

- **Returns**

  An empty index with stable insertion order across updates.

- **Example**

  ```ts
  import { createSpatialIndex } from '@one-touch/spatial'
  const index = createSpatialIndex()
  index.insert('a', { x: 0, y: 0, width: 10, height: 10 })
  index.queryPoint({ x: 1, y: 2 }) // ['a']
  ```

- **See also**

  [SpatialIndex](./spatial.md#spatial-index) · [Package guide](../packages/spatial.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/spatial/src/core.ts)

## SpatialIndex {#spatial-index}

Mutable rectangle index keyed by caller-owned identifiers.

- **Import** `one-touch/spatial`, `@one-touch/spatial`

- **Type**

  ```ts
  interface SpatialIndex<Id> {
    readonly size: number
    insert(id: Id, rect: Rect): void
    update(id: Id, rect: Rect): void
    remove(id: Id): boolean
    clear(): void
    queryPoint(point: Point): Id[]
    queryRect(rect: Rect): Id[]
    nearest(point: Point, radius?: number): Id | undefined
  }
  ```

- **Members**

  - `size` Number of indexed objects.
  - `insert` Register a new identifier and copy its bounds.
  - `update` Replace existing bounds without changing insertion order.
  - `remove` Return whether an object was removed.
  - `clear` Discard all entries.
  - `queryPoint` Find inclusive hits in insertion order.
  - `queryRect` Find positive-area overlaps in insertion order.
  - `nearest` Return the first closest rectangle within the optional radius.

- **Example**

  ```ts
  import type { SpatialIndex } from 'one-touch/spatial'

  type Query = SpatialIndex<string>['queryRect']
  ```

- **See also**

  [Rect](./math-rect.md#rect) · [Point](./math-geometry.md#point) · [Package guide](../packages/spatial.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/spatial/src/core.ts)
