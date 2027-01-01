---
outline: 2
pageClass: api-detail
---

# Timelines {#overview}

## createTimeline() {#create-timeline}

Bind a motion to its renderer. Each playback starts at zero elapsed time.

- **Import** `one-touch/animation`, `@one-touch/animation`

- **Type**

  ```ts
  function createTimeline<T extends AnimationSample>(
    sample: (elapsed: number) => T,
    onUpdate: (sample: T) => void,
  ): Timeline
  ```

- **Parameters**

  - `sample` — Motion sampled in milliseconds.
  - `onUpdate` — Render the full sample.

- **Returns**

  A reusable timeline that completes on the first terminal sample.

- **Example**

  ```ts
  import { createTimeline } from 'one-touch/animation'
  import { createSpring } from 'one-touch/physics'
  const slide = createTimeline(createSpring(0, 100), s => console.log(s.value))
  slide()(0) // logs 0
  ```

- **See also**

  [AnimationSample](./playback.md#animation-sample) · [Timeline](./animation.md#timeline) · [Package guide](../packages/animation.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/animation/src/timeline.ts)

## delay() {#delay}

Wait without rendering.

- **Import** `one-touch/animation`, `@one-touch/animation`

- **Type**

  ```ts
  function delay(duration: number): Timeline
  ```

- **Parameters**

  - `duration` — Finite nonnegative milliseconds.

- **Returns**

  A timeline preserving excess frame time for the next step.

- **Example**

  ```ts
  import { delay } from 'one-touch/animation'
  delay(20)()(25) // 20
  ```

- **See also**

  [Timeline](./animation.md#timeline) · [Package guide](../packages/animation.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/animation/src/timeline.ts)

## parallel() {#parallel}

Start children together and retire each completed step.

- **Import** `one-touch/animation`, `@one-touch/animation`

- **Type**

  ```ts
  function parallel(...children: Timeline[]): Timeline
  ```

- **Parameters**

  - `children` — Timelines sharing a clock.

- **Returns**

  A timeline that completes with the slowest child.

- **Example**

  ```ts
  import { parallel, delay } from 'one-touch/animation'
  parallel(delay(10), delay(20))()(25) // 20
  ```

- **See also**

  [Timeline](./animation.md#timeline) · [Package guide](../packages/animation.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/animation/src/timeline.ts)

## repeat() {#repeat}

Repeat with fresh child state on every pass.

- **Import** `one-touch/animation`, `@one-touch/animation`

- **Type**

  ```ts
  function repeat(child: Timeline, count: number): Timeline
  ```

- **Parameters**

  - `child` — Timeline to restart.
  - `count` — Total passes, a nonnegative safe integer.

- **Returns**

  A timeline that skips the child for zero passes.

- **Example**

  ```ts
  import { repeat, delay } from 'one-touch/animation'
  repeat(delay(5), 3)()(15) // 15
  ```

- **See also**

  [Timeline](./animation.md#timeline) · [Package guide](../packages/animation.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/animation/src/timeline.ts)

## sequence() {#sequence}

Play timelines in argument order.

- **Import** `one-touch/animation`, `@one-touch/animation`

- **Type**

  ```ts
  function sequence(...children: Timeline[]): Timeline
  ```

- **Parameters**

  - `children` — Steps to play once each.

- **Returns**

  A timeline that completes with the last step.

- **Example**

  ```ts
  import { sequence, delay } from 'one-touch/animation'
  sequence(delay(10), delay(20))()(35) // 30
  ```

- **See also**

  [Timeline](./animation.md#timeline) · [Package guide](../packages/animation.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/animation/src/timeline.ts)

## Timeline {#timeline}

Create isolated playback state. Each step receives elapsed milliseconds and returns the completion time in milliseconds, or undefined while active.

- **Import** `one-touch/animation`, `@one-touch/animation`

- **Type**

  ```ts
  type Timeline = () => (
    elapsed: number,
    isActive?: () => boolean,
  ) => number | undefined
  ```

- **Example**

  ```ts
  import type { Timeline } from 'one-touch/animation'

  const wait: Timeline = () => elapsed => (elapsed >= 100 ? 100 : undefined)
  ```

- **See also**

  [Package guide](../packages/animation.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/animation/src/types.ts)
