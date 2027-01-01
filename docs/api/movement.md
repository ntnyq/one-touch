---
outline: 2
pageClass: api-detail
---

# Move, resize & rotate {#overview}

## createMove() {#create-move}

Snap the top-left position before constraining the entire rectangle.

- **Import** `one-touch/interactions`, `@one-touch/interactions`

- **Type**

  ```ts
  function createMove(options?: MoveOptions): (
    initialRect: Rect,
    movement: Point,
  ) => {
    initialRect: Rect
    rect: {
      x: number
      y: number
      width: number
      height: number
    }
    deltaRect: {
      x: number
      y: number
      width: number
      height: number
    }
  }
  ```

- **Parameters**

  - `options` — Fixed container and grid spacing.

- **Returns**

  A calculator taking the original rectangle and cumulative movement.

- **Example**

  ```ts
  import { createMove } from 'one-touch/interactions'
  const move = createMove({ grid: { x: 10 } })
  move({ x: 20, y: 30, width: 100, height: 80 }, { x: 126, y: 83 }).rect.x // 150
  ```

- **See also**

  [MoveOptions](./movement.md#move-options) · [Rect](./math-rect.md#rect) · [Point](./math-geometry.md#point) · [Package guide](../packages/interactions.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/move.ts)

## createRotate() {#create-rotate}

Accumulate shortest turns around a fixed pivot in screen coordinates.

- **Import** `one-touch/interactions`, `@one-touch/interactions`

- **Type**

  ```ts
  function createRotate(options: RotateOptions): (
    previous: Point,
    current: Point,
    rawRotation?: number,
  ) => {
    deltaRotation: number
    rawRotation: number
    rotation: number
  }
  ```

- **Parameters**

  - `options` — Center and optional display snapping.

- **Returns**

  Pass successive points and the prior rawRotation (initially zero). A point at the pivot contributes no turn.

- **Example**

  ```ts
  import { createRotate } from 'one-touch/interactions'
  const rotate = createRotate({ center: { x: 0, y: 0 } })
  rotate({ x: 1, y: 0 }, { x: 0, y: 1 }).rotation // 90
  ```

- **See also**

  [RotateOptions](./movement.md#rotate-options) · [Point](./math-geometry.md#point) · [Package guide](../packages/interactions.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/rotate.ts)

## createResize() {#create-resize}

Resolve handle directions, size limits and the optional aspect ratio.

- **Import** `one-touch/interactions`, `@one-touch/interactions`

- **Type**

  ```ts
  function createResize(options: ResizeOptions): (
    initialRect: Rect,
    movement: Point,
  ) => {
    initialRect: Rect
    edges: {
      left?: boolean
      top?: boolean
      right?: boolean
      bottom?: boolean
    }
    deltaRect: {
      x: number
      y: number
      width: number
      height: number
    }
    rect: {
      x: number
      y: number
      width: number
      height: number
    }
  }
  ```

- **Parameters**

  - `options` — Fixed constraints for one handle.

- **Returns**

  A calculator taking the original rectangle and cumulative movement.

- **Example**

  ```ts
  import { createResize } from 'one-touch/interactions'
  const resize = createResize({ edges: { left: true } })
  resize({ x: 0, y: 0, width: 100, height: 50 }, { x: 20, y: 0 }).rect.width // 80
  ```

- **See also**

  [ResizeOptions](./movement.md#resize-options) · [Rect](./math-rect.md#rect) · [Point](./math-geometry.md#point) · [Package guide](../packages/interactions.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/resize.ts)

## createGroupTransform() {#create-group-transform}

Transform all original rectangles around one pivot.

- **Import** `one-touch/interactions`, `@one-touch/interactions`

- **Type**

  ```ts
  function createGroupTransform(
    items: readonly Rect[],
    pivot: Point,
  ): (
    center: Point,
    scale: number,
    rotation: number,
  ) => {
    matrix: import('@one-touch/math').Matrix
    rects: Rect[]
  }
  ```

- **Parameters**

  - `items` — Source bounds in drawing order.
  - `pivot` — Initial center in local coordinates.

- **Returns**

  A calculator taking the new pivot, total scale and clockwise degrees and returning the common matrix and bounds.

- **Example**

  ```ts
  import { createGroupTransform } from 'one-touch/interactions'
  const box = { x: 0, y: 0, width: 2, height: 2 }
  createGroupTransform([box], box)({ x: 5, y: 0 }, 2, 0).rects[0]?.width // 4
  ```

- **See also**

  [Rect](./math-rect.md#rect) · [Point](./math-geometry.md#point) · [Matrix](./math-matrix.md#matrix) · [Package guide](../packages/interactions.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/group.ts)

## createPathDrag() {#create-path-drag}

Constrain a pointer to a polyline.

- **Import** `one-touch/interactions`, `@one-touch/interactions`

- **Type**

  ```ts
  function createPathDrag(
    vertices: readonly Point[],
  ): (pointer: Point, grabOffset?: Point) => Point
  ```

- **Parameters**

  - `vertices` — Nonempty ordered path, copied once.

- **Returns**

  A projector taking the pointer and optional offset from the handle to the initial press. Ties favor the earliest segment.

- **Example**

  ```ts
  import { createPathDrag } from 'one-touch/interactions'
  createPathDrag([
    { x: 0, y: 0 },
    { x: 10, y: 0 },
  ])({ x: 4, y: 8 }) // {x:4,y:0}
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Package guide](../packages/interactions.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/controls.ts)

## MoveOptions {#move-options}

Translation constraints in the drag coordinate system.

- **Import** `one-touch/interactions`, `@one-touch/interactions`

- **Type**

  ```ts
  interface MoveOptions {
    bounds?: Rect
    grid?: Partial<Point>
  }
  ```

- **Members**

  - `bounds` Container that must contain the initial rectangle.
  - `grid` Top-left position increments from the coordinate origin. Zero disables an axis.

- **Example**

  ```ts
  import type { MoveOptions } from 'one-touch/interactions'

  type Limits = MoveOptions['bounds']
  ```

- **See also**

  [Rect](./math-rect.md#rect) · [Point](./math-geometry.md#point) · [Package guide](../packages/interactions.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/types.ts)

## RotateOptions {#rotate-options}

Fixed pivot and display snapping for one rotation gesture.

- **Import** `one-touch/interactions`, `@one-touch/interactions`

- **Type**

  ```ts
  interface RotateOptions {
    center: Point
    snapAngles?: readonly number[]
    snapTolerance?: number
  }
  ```

- **Members**

  - `center` Pivot in pointer coordinates.
  - `snapAngles` Preferred clockwise orientations in degrees.
  - `snapTolerance` Inclusive snap radius in degrees from zero to 180.

- **Example**

  ```ts
  import type { RotateOptions } from 'one-touch/interactions'

  const options: RotateOptions = {
    center: { x: 10, y: 10 },
    snapAngles: [0, 90],
  }
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Package guide](../packages/interactions.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/types.ts)

## ResizeEdges {#resize-edges}

Activate one edge or two adjacent edges.

- **Import** `one-touch/interactions`, `@one-touch/interactions`

- **Type**

  ```ts
  interface ResizeEdges {
    left?: boolean
    top?: boolean
    right?: boolean
    bottom?: boolean
  }
  ```

- **Members**

  - `left` Move the left edge.
  - `top` Move the top edge.
  - `right` Move the right edge.
  - `bottom` Move the bottom edge.

- **Example**

  ```ts
  import type { ResizeEdges } from 'one-touch/interactions'

  const handle: ResizeEdges = { right: true, bottom: true }
  ```

- **See also**

  [Package guide](../packages/interactions.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/types.ts)

## ResizeOptions {#resize-options}

Constraints applied to an axis-aligned selection.

- **Import** `one-touch/interactions`, `@one-touch/interactions`

- **Type**

  ```ts
  interface ResizeOptions {
    edges: ResizeEdges
    minSize?: Partial<Pick<Rect, 'width' | 'height'>>
    maxSize?: Partial<Pick<Rect, 'width' | 'height'>>
    bounds?: Rect
    aspectRatio?: number
    grid?: Partial<Point>
  }
  ```

- **Members**

  - `edges` Handle selected on press.
  - `minSize` Lower limits per dimension.
  - `maxSize` Upper limits per dimension.
  - `bounds` Outer container in the selection's coordinates.
  - `aspectRatio` Width divided by height. Omit for independent axes.
  - `grid` Size increments per axis. Zero disables snapping.

- **Example**

  ```ts
  import type { ResizeOptions } from 'one-touch/interactions'

  const options: ResizeOptions = { edges: { right: true } }
  ```

- **See also**

  [ResizeEdges](./movement.md#resize-edges) · [Rect](./math-rect.md#rect) · [Point](./math-geometry.md#point) · [Package guide](../packages/interactions.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/types.ts)
