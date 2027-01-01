---
outline: 2
pageClass: api-detail
---

# Sorting & drop targets {#overview}

## createSortable() {#create-sortable}

Reorder a list by crossing item centers in ascending layout order.

- **Import** `one-touch/interactions`, `@one-touch/interactions`

- **Type**

  ```ts
  function createSortable(options?: SortableOptions): <T extends Rect>(
    items: readonly T[],
    fromIndex: number,
    pointer: Point,
  ) => {
    fromIndex: number
    toIndex: number
    items: T[]
  }
  ```

- **Parameters**

  - `options` — Layout orientation.

- **Returns**

  A calculator taking the original list, source index and pointer. The destination index refers to the reordered list.

- **Example**

  ```ts
  import { createSortable } from 'one-touch/interactions'
  const box = { x: 0, y: 0, width: 10, height: 10 }
  createSortable()([box, { ...box, y: 10 }], 0, { x: 0, y: 15 }).toIndex // 1
  ```

- **See also**

  [SortableOptions](./sorting.md#sortable-options) · [Rect](./math-rect.md#rect) · [Point](./math-geometry.md#point) · [Package guide](../packages/interactions.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/sortable.ts)

## createReorder() {#create-reorder}

Swap grid items when dragging across a cell.

- **Import** `one-touch/interactions`, `@one-touch/interactions`

- **Type**

  ```ts
  function createReorder(): <T extends Rect>(
    items: readonly T[],
    fromIndex: number,
    pointer: Point,
  ) => {
    items: T[]
    fromIndex: number
    toIndex: number
  }
  ```

- **Returns**

  A calculator taking layout, source index and pointer. Gaps preserve order.

- **Example**

  ```ts
  import { createReorder } from 'one-touch/interactions'
  const box = { x: 0, y: 0, width: 2, height: 2 }
  createReorder()([box, { ...box, x: 4 }], 0, { x: 5, y: 1 }).toIndex // 1
  ```

- **See also**

  [Rect](./math-rect.md#rect) · [Point](./math-geometry.md#point) · [Package guide](../packages/interactions.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/group.ts)

## createDropzone() {#create-dropzone}

Track a single drag across dynamically registered destinations.

- **Import** `one-touch/interactions`, `@one-touch/interactions`

- **Type**

  ```ts
  function createDropzone<T = unknown>(
    initial?: DropzoneOptions<T>,
  ): {
    register: (options: DropzoneOptions<T>) => () => void
    update: (item: T, pointer: Point, rect: Rect) => void
    refresh: () => void
    drop: () => boolean
    cancel: () => void
    destroy: () => void
  }
  ```

- **Parameters**

  - `initial` — Optional first destination.

- **Returns**

  Register targets, update hover, drop once, cancel or destroy.

- **Example**

  ```ts
  import { createDropzone } from 'one-touch/interactions'
  const rect = { x: 0, y: 0, width: 100, height: 50 }
  const zones = createDropzone<string>({
    getRect: () => rect,
    onDrop: console.log,
  })
  zones.update('card', { x: 20, y: 20 }, rect)
  zones.drop()
  zones.destroy()
  ```

- **See also**

  [DropzoneOptions](./sorting.md#dropzone-options) · [Point](./math-geometry.md#point) · [Rect](./math-rect.md#rect) · [Package guide](../packages/interactions.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/dropzone.ts)

## SortableOptions {#sortable-options}

Linear list ordering.

- **Import** `one-touch/interactions`, `@one-touch/interactions`

- **Type**

  ```ts
  interface SortableOptions {
    readonly horizontal?: boolean
  }
  ```

- **Members**

  - `horizontal` Compare horizontal positions instead of vertical positions.

- **Example**

  ```ts
  import type { SortableOptions } from 'one-touch/interactions'

  const options: SortableOptions = { horizontal: true }
  ```

- **See also**

  [Package guide](../packages/interactions.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/types.ts)

## DropEvent {#drop-event}

Drag geometry in one coordinate space.

- **Import** `one-touch/interactions`, `@one-touch/interactions`

- **Type**

  ```ts
  interface DropEvent<T> {
    item: T
    pointer: Point
    rect: Rect
    target: Rect
  }
  ```

- **Members**

  - `item` Application payload.
  - `pointer` Current pointer position.
  - `rect` Current dragged rectangle.
  - `target` Measured destination rectangle.

- **Example**

  ```ts
  import type { DropEvent } from 'one-touch/interactions'

  const itemId = (event: DropEvent<string>) => event.item
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Rect](./math-rect.md#rect) · [Package guide](../packages/interactions.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/types.ts)

## DropzoneOptions {#dropzone-options}

Destination eligibility, geometry and callbacks.

- **Import** `one-touch/interactions`, `@one-touch/interactions`

- **Type**

  ```ts
  interface DropzoneOptions<T> {
    getRect: () => Rect
    accept?: (item: T) => boolean
    priority?: number
    overlap?:
      | (typeof OVERLAP)[keyof typeof OVERLAP]
      | number
      | ((event: DropEvent<T>) => boolean)
    onEnter?: (event: DropEvent<T>) => void
    onMove?: (event: DropEvent<T>) => void
    onLeave?: (event: DropEvent<T>) => void
    onDrop?: (event: DropEvent<T>) => void
  }
  ```

- **Members**

  - `getRect` Measure on each hit test, including release.
  - `accept` Reject incompatible items or disabled targets.
  - `priority` Larger values win, then later registrations.
  - `overlap` Built-in test, minimum fraction of dragged area, or custom predicate.
  - `onEnter` First matching frame.
  - `onMove` Each matching update.
  - `onLeave` Exit, removal or cancellation with the last matching frame.
  - `onDrop` Exclusive commit on successful release.

- **Example**

  ```ts
  import type { DropzoneOptions } from 'one-touch/interactions'

  type Accept = DropzoneOptions<string>['accept']
  ```

- **See also**

  [Rect](./math-rect.md#rect) · [DropEvent](./sorting.md#drop-event) · [Package guide](../packages/interactions.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/types.ts)
