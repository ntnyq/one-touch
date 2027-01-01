---
outline: 2
pageClass: api-detail
---

# Playback controls {#overview}

## animate() {#animate}

Start a motion immediately using the same controls as a composed timeline.

- **Import** `one-touch/animation`, `@one-touch/animation`

- **Type**

  ```ts
  function animate<T extends AnimationSample>(
    sample: (elapsed: number) => T,
    options: PlaybackOptions<T>,
  ): {
    getStatus: () => 'cancelled' | 'completed' | 'idle' | 'paused' | 'running'
    play(): void
    pause(): void
    resume(): void
    cancel(): void
  }
  ```

- **Parameters**

  - `sample` — Motion sampled in elapsed milliseconds.
  - `options` — Renderer, frame source and lifecycle callbacks.

- **Returns**

  A running controller.

- **Example**

  ```ts
  import { animate } from 'one-touch/animation'
  import { createSpring } from 'one-touch/physics'
  const player = animate(createSpring(0, 100), {
    onUpdate: s => console.log(s.value),
  })
  player.cancel()
  ```

- **See also**

  [AnimationSample](./playback.md#animation-sample) · [PlaybackOptions](./playback.md#playback-options) · [Package guide](../packages/animation.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/animation/src/controller.ts)

## createAnimationController() {#create-animation-controller}

Prepare a single playback. The first frame after play or resume has zero delta.

- **Import** `one-touch/animation`, `@one-touch/animation`

- **Type**

  ```ts
  function createAnimationController(
    timeline: Timeline,
    options?: AnimationOptions,
  ): {
    getStatus: () => 'cancelled' | 'completed' | 'idle' | 'paused' | 'running'
    play(): void
    pause(): void
    resume(): void
    cancel(): void
  }
  ```

- **Parameters**

  - `timeline` — Reusable animation or composition.
  - `options` — Frame source and terminal callbacks.

- **Returns**

  An idle controller. Stale callbacks are ignored even after resuming.

- **Example**

  ```ts
  import { createAnimationController, delay } from 'one-touch/animation'
  const player = createAnimationController(delay(250))
  player.play()
  player.pause()
  player.resume()
  player.cancel()
  ```

- **See also**

  [Timeline](./animation.md#timeline) · [AnimationOptions](./playback.md#animation-options) · [Package guide](../packages/animation.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/animation/src/controller.ts)

## AnimationOptions {#animation-options}

Playback hooks shared by individual motions and groups.

- **Import** `one-touch/animation`, `@one-touch/animation`

- **Type**

  ```ts
  interface AnimationOptions {
    scheduler?: FrameScheduler
    onComplete?: () => void
    onCancel?: () => void
  }
  ```

- **Members**

  - `scheduler` Frame source.
  - `onComplete` Called once after natural completion.
  - `onCancel` Called once on explicit cancellation before completion.

- **Example**

  ```ts
  import type { AnimationOptions } from 'one-touch/animation'

  const options: AnimationOptions = { onComplete: () => console.log('done') }
  ```

- **See also**

  [FrameScheduler](./playback.md#frame-scheduler) · [Package guide](../packages/animation.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/animation/src/types.ts)

## AnimationSample {#animation-sample}

Structural contract shared by scalar and multidimensional motion samples.

- **Import** `one-touch/animation`, `@one-touch/animation`

- **Type**

  ```ts
  interface AnimationSample {
    readonly isDone: boolean
  }
  ```

- **Members**

  - `isDone` Stop sampling after rendering this frame.

- **Example**

  ```ts
  import type { AnimationSample } from 'one-touch/animation'

  const finished = (sample: AnimationSample) => sample.isDone
  ```

- **See also**

  [Package guide](../packages/animation.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/animation/src/types.ts)

## FrameScheduler {#frame-scheduler}

A one-shot asynchronous frame source using monotonically increasing milliseconds.

- **Import** `one-touch/animation`, `@one-touch/animation`

- **Type**

  ```ts
  interface FrameScheduler {
    request: (callback: (time: number) => void) => number
    cancel: (handle: number) => void
  }
  ```

- **Members**

  - `request` Queue a callback and return its cancellation handle.
  - `cancel` Remove a pending callback by handle.

- **Example**

  ```ts
  import type { FrameScheduler } from 'one-touch/animation'

  type RequestFrame = FrameScheduler['request']
  ```

- **See also**

  [Package guide](../packages/animation.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/animation/src/types.ts)

## PlaybackOptions {#playback-options}

Motion sampler and update callback share the complete sample type.

- **Import** `one-touch/animation`, `@one-touch/animation`

- **Type**

  ```ts
  interface PlaybackOptions<T> extends AnimationOptions {
    onUpdate: (sample: T) => void
  }
  ```

- **Members**

  - `onUpdate` Receive every sample, including the final one.

- **Example**

  ```ts
  import type { PlaybackOptions } from 'one-touch/animation'

  type Update = PlaybackOptions<number>['onUpdate']
  ```

- **See also**

  [AnimationOptions](./playback.md#animation-options) · [Package guide](../packages/animation.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/animation/src/types.ts)
