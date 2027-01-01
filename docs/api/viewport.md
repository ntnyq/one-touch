---
outline: 2
pageClass: api-detail
---

# Viewport & boundaries {#overview}

## createSnap() {#create-snap}

Choose a target by speed, direction and projected distance.

- **Import** `one-touch/physics`, `@one-touch/physics`

- **Type**

  ```ts
  function createSnap(
    points: readonly number[],
    options?: SnapOptions,
  ): (position: number, velocity: number) => number
  ```

- **Parameters**

  - `points` — Nonempty finite targets in tie-breaking order.
  - `options` — Flick threshold and prediction time.

- **Returns**

  A selector taking position and signed units/ms.

- **Example**

  ```ts
  import { createSnap } from 'one-touch/physics'
  createSnap([0, 100, 200])(10, 0.5) // 100
  ```

- **See also**

  [SnapOptions](./viewport.md#snap-options) · [Package guide](../packages/physics.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/motion.ts)

## createTransformMapper() {#create-transform-mapper}

Map cumulative transform data for display without changing recognizer events.

- **Import** `one-touch/physics`, `@one-touch/physics`

- **Type**

  ```ts
  function createTransformMapper(options?: TransformMappingOptions): (sample: {
    scale: number
    rotation: number
    center: NonNullable<TransformMappingOptions['origin']>
  }) => {
    scale: number
    rotation: number
    origin: {
      x: number
      y: number
    }
  }
  ```

- **Parameters**

  - `options` — Sensitivity, optional snapping angles and fixed pivot.

- **Returns**

  A pure mapper accepting a transform event or its scale, rotation and center.

- **Example**

  ```ts
  import { createTransformMapper } from 'one-touch/physics'
  const map = createTransformMapper({
    scaleSensitivity: 0.5,
    snapAngles: [0, 90],
  })
  map({ scale: 4, rotation: 448, center: { x: 10, y: 20 } }) // scale 2, rotation 450
  ```

- **See also**

  [TransformMappingOptions](./viewport.md#transform-mapping-options) · [Package guide](../packages/physics.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/transform.ts)

## createViewport() {#create-viewport}

Control a fitted surface without relying on a host animation clock.

- **Import** `one-touch/physics`, `@one-touch/physics`

- **Type**

  ```ts
  function createViewport(
    size: () => {
      width: number
      height: number
    },
    maxScale: number,
  ): {
    getState: () => View
    interrupt: () => void
    restore: (next: View) => View
    zoom(value: number, options?: { pivot?: Offset; delta?: Offset }): View
    pan(delta: Offset, extent?: number): View
    release(
      velocity: Offset,
      points?: {
        x?: readonly number[]
        y?: readonly number[]
      },
    ): (elapsed: number) => {
      view: View
      isDone: boolean
    }
  }
  ```

- **Parameters**

  - `size` — Current fitted dimensions in pixels.
  - `maxScale` — Maximum magnification, at least one.

- **Returns**

  View operations and interruptible elapsed-time motion.

  `zoom(value, options?)` applies `options.delta` in pixels before scaling around `options.pivot`, a pixel offset from the viewport center. Movement defaults to zero and the pivot defaults to the center. The absolute scale is clamped between 1 and `maxScale`, then translation is constrained to the content bounds.

- **Example**

  ```ts
  import { createViewport } from 'one-touch/physics'
  const view = createViewport(() => ({ width: 200, height: 100 }), 4)
  view.zoom(2, { pivot: { x: 20, y: 0 } }) // x = -20
  const sample = view.release({ x: 1, y: 0 })
  sample(16)
  view.interrupt()
  ```

- **See also**

  [Package guide](../packages/physics.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/viewport.ts)

## clamp() {#clamp}

Limit a position to an inclusive range.

- **Import** `one-touch/physics`, `@one-touch/physics`

- **Type**

  ```ts
  function clamp(value: number, min: number, max: number): number
  ```

- **Parameters**

  - `value` — Input position.
  - `min` — Lower bound.
  - `max` — Upper bound.

- **Returns**

  The nearest in-range position.

- **Example**

  ```ts
  import { clamp } from 'one-touch/physics'
  clamp(12, 0, 10) // 10
  ```

- **See also**

  [Package guide](../packages/physics.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/core.ts)

## rubberband() {#rubberband}

Compress overscroll on either side of a range.

- **Import** `one-touch/physics`, `@one-touch/physics`

- **Type**

  ```ts
  function rubberband(
    value: number,
    min: number,
    max: number,
    extent: number,
  ): number
  ```

- **Parameters**

  - `value` — Input position.
  - `min` — Lower bound.
  - `max` — Upper bound.
  - `extent` — Positive asymptotic overscroll distance.

- **Returns**

  Display position with resistance.

- **Example**

  ```ts
  import { rubberband } from 'one-touch/physics'
  rubberband(120, 0, 100, 20) // 110
  ```

- **See also**

  [Package guide](../packages/physics.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/core.ts)

## snap() {#snap}

Find the nearest target.

- **Import** `one-touch/physics`, `@one-touch/physics`

- **Type**

  ```ts
  function snap(value: number, points: readonly number[]): number
  ```

- **Parameters**

  - `value` — Input position.
  - `points` — Nonempty list of targets.

- **Returns**

  The first closest target.

- **Example**

  ```ts
  import { snap } from 'one-touch/physics'
  snap(7, [0, 10]) // 10
  ```

- **See also**

  [Package guide](../packages/physics.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/core.ts)

## SnapOptions {#snap-options}

Directional release policy.

- **Import** `one-touch/physics`, `@one-touch/physics`

- **Type**

  ```ts
  interface SnapOptions {
    readonly threshold?: number
    readonly projection?: number
  }
  ```

- **Members**

  - `threshold` Speed in units/ms at which a flick advances at least one target when possible.
  - `projection` Linear prediction interval in milliseconds for flicks.

- **Example**

  ```ts
  import type { SnapOptions } from 'one-touch/physics'

  const options: SnapOptions = { threshold: 0.3, projection: 120 }
  ```

- **See also**

  [Package guide](../packages/physics.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/types.ts)

## TransformMappingOptions {#transform-mapping-options}

Display policy for cumulative transform samples. Angles use degrees.

- **Import** `one-touch/physics`, `@one-touch/physics`

- **Type**

  ```ts
  interface TransformMappingOptions {
    readonly scaleSensitivity?: number
    readonly rotationSensitivity?: number
    readonly snapAngles?: readonly number[]
    readonly snapTolerance?: number
    readonly origin?: {
      readonly x: number
      readonly y: number
    }
  }
  ```

- **Members**

  - `scaleSensitivity` Exponent applied to the relative zoom factor. Zero fixes it at one.
  - `rotationSensitivity` Nonnegative multiplier applied before angular snapping.
  - `snapAngles` Candidate orientations, repeated every turn. The first wins ties.
  - `snapTolerance` Inclusive distance in degrees to the nearest orientation.
  - `origin` Fixed focal point in input coordinates. Omit to follow the contact center.

- **Example**

  ```ts
  import type { TransformMappingOptions } from 'one-touch/physics'

  const options: TransformMappingOptions = {
    snapAngles: [0, 90, 180],
    snapTolerance: 4,
  }
  ```

- **See also**

  [Package guide](../packages/physics.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/types.ts)
