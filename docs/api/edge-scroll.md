---
outline: 2
pageClass: api-detail
---

# Edge scrolling {#overview}

## createAutoScroll() {#create-auto-scroll}

Compute host-driven edge scrolling for one frame.

- **Import** `one-touch/interactions`, `@one-touch/interactions`

- **Type**

  ```ts
  function createAutoScroll(
    options?: EdgeScrollOptions,
  ): (viewport: Rect, pointer: Point | null, deltaMs: number) => Point
  ```

- **Parameters**

  - `options` — Edge velocity curve shared by both axes.

- **Returns**

  A step taking viewport, pointer or null on release, and frame duration in ms. Apply the returned delta once.

- **Example**

  ```ts
  import { createAutoScroll } from 'one-touch/interactions'
  createAutoScroll()(
    { x: 0, y: 0, width: 200, height: 200 },
    { x: 0, y: 100 },
    10,
  ).x // -8
  ```

- **See also**

  [EdgeScrollOptions](./edge-scroll.md#edge-scroll-options) · [Rect](./math-rect.md#rect) · [Point](./math-geometry.md#point) · [Package guide](../packages/interactions.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/scroll.ts)

## createEdgeVelocity() {#create-edge-velocity}

Resolve an edge velocity curve once per controller.

- **Import** `one-touch/interactions`, `@one-touch/interactions`

- **Type**

  ```ts
  function createEdgeVelocity(
    options?: EdgeScrollOptions,
  ): (position: number, extent: number) => number
  ```

- **Parameters**

  - `options` — Distance threshold, maximum speed and exponent.

- **Returns**

  Signed speed from a local coordinate and visible extent.

- **Example**

  ```ts
  import { createEdgeVelocity } from 'one-touch/interactions'
  createEdgeVelocity()(30, 200) // -200 units per second
  ```

- **See also**

  [EdgeScrollOptions](./edge-scroll.md#edge-scroll-options) · [Package guide](../packages/interactions.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/scroll.ts)

## EdgeScrollOptions {#edge-scroll-options}

Velocity curve near either end of a scrollable axis.

- **Import** `one-touch/interactions`, `@one-touch/interactions`

- **Type**

  ```ts
  interface EdgeScrollOptions {
    threshold?: number
    maxSpeed?: number
    acceleration?: number
  }
  ```

- **Members**

  - `threshold` Active distance from the edge.
  - `maxSpeed` Maximum units per second.
  - `acceleration` Positive curve exponent.

- **Example**

  ```ts
  import type { EdgeScrollOptions } from 'one-touch/interactions'

  const options: EdgeScrollOptions = { threshold: 32 }
  ```

- **See also**

  [Package guide](../packages/interactions.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/types.ts)
