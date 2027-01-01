---
outline: 2
pageClass: api-detail
---

# Nested scrolling {#overview}

## createScroll() {#create-scroll}

Compute the scroll range and clamp the initial offset.

- **Import** `one-touch/scroll`, `@one-touch/scroll`

- **Type**

  ```ts
  function createScroll(
    content: number,
    viewport: number,
    offset?: number,
  ): ScrollState
  ```

- **Parameters**

  - `content` — Nonnegative content length.
  - `viewport` — Nonnegative visible length.
  - `offset` — Initial signed position in layout units.

- **Returns**

  The scroll range and clamped offset, both zero when the content fits.

- **Example**

  ```ts
  import { createScroll } from '@one-touch/scroll'
  createScroll(100, 40, 70) // {max:60,offset:60}
  ```

- **See also**

  [ScrollState](./scroll.md#scroll-state) · [Package guide](../packages/scroll.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/scroll/src/core.ts)

## scrollBy() {#scroll-by}

Apply a single scroll delta, visiting the innermost surface first.

- **Import** `one-touch/scroll`, `@one-touch/scroll`

- **Type**

  ```ts
  function scrollBy(states: readonly ScrollState[], delta: number): ScrollResult
  ```

- **Parameters**

  - `states` — Inner to outer bounds and positions.
  - `delta` — Signed displacement, positive toward the end.

- **Returns**

  New states, the signed remainder and the next surface index, or -1 if none can move.

- **Example**

  ```ts
  import { createScroll, scrollBy } from '@one-touch/scroll'
  scrollBy([createScroll(50, 40)], 15).remaining // 5
  ```

- **See also**

  [ScrollState](./scroll.md#scroll-state) · [ScrollResult](./scroll.md#scroll-result) · [Package guide](../packages/scroll.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/scroll/src/core.ts)

## createScrollInertia() {#create-scroll-inertia}

Sample one decay across nested surfaces without restarting at boundaries.

- **Import** `one-touch/scroll`, `@one-touch/scroll`

- **Type**

  ```ts
  function createScrollInertia(
    states: readonly ScrollState[],
    velocity: number,
    options?: DecayOptions,
  ): (elapsed: number) => {
    states: readonly ScrollState[]
    remaining: number
    activeIndex: number
    velocity: number
    isDone: boolean
  }
  ```

- **Parameters**

  - `states` — Inner to outer release positions.
  - `velocity` — Signed layout units per millisecond.
  - `options` — Physics decay friction and rest speed.

- **Returns**

  A sampler of elapsed milliseconds since release.

- **Example**

  ```ts
  import { createScroll, createScrollInertia } from '@one-touch/scroll'
  const sample = createScrollInertia([createScroll(100, 40)], 1)
  sample(1000).isDone // true
  ```

- **See also**

  [ScrollState](./scroll.md#scroll-state) · [DecayOptions](./physics.md#decay-options) · [Package guide](../packages/scroll.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/scroll/src/core.ts)

## ScrollState {#scroll-state}

One axis of a bounded scroll surface, in layout units.

- **Import** `one-touch/scroll`, `@one-touch/scroll`

- **Type**

  ```ts
  interface ScrollState {
    readonly offset: number
    readonly max: number
  }
  ```

- **Members**

  - `offset` Current distance from the start.
  - `max` Largest offset, zero when the content fits.

- **Example**

  ```ts
  import type { ScrollState } from 'one-touch/scroll'

  const scroll: ScrollState = { offset: 0, max: 240 }
  ```

- **See also**

  [Package guide](../packages/scroll.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/scroll/src/core.ts)

## ScrollResult {#scroll-result}

Result of distributing a signed displacement from inner to outer surfaces.

- **Import** `one-touch/scroll`, `@one-touch/scroll`

- **Type**

  ```ts
  interface ScrollResult {
    readonly states: readonly ScrollState[]
    readonly remaining: number
    readonly activeIndex: number
  }
  ```

- **Members**

  - `states` New states in the original order.
  - `remaining` Signed displacement left after reaching the outer edge.
  - `activeIndex` Index accepting the next displacement, or -1 at the outer limit.

- **Example**

  ```ts
  import type { ScrollResult } from 'one-touch/scroll'

  const remainder = (result: ScrollResult) => result.remaining
  ```

- **See also**

  [ScrollState](./scroll.md#scroll-state) · [Package guide](../packages/scroll.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/scroll/src/core.ts)
