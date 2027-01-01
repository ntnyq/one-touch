---
outline: 2
pageClass: api-detail
---

# Digital ink {#overview}

## createStroke() {#create-stroke}

Convert timed pen input to a pressure and velocity sensitive centerline.

- **Import** `one-touch/ink`, `@one-touch/ink`

- **Type**

  ```ts
  function createStroke(
    samples: readonly InkSample[],
    options?: BrushOptions,
  ): StrokePoint[]
  ```

- **Parameters**

  - `samples` — Observations ordered by timestamp.
  - `options` — Diameter, smoothing and taper settings.

- **Returns**

  Timed centerline points, including interpolated taper boundaries when needed.

- **Example**

  ```ts
  import { createStroke } from '@one-touch/ink'
  createStroke([{ x: 0, y: 0, time: 0, pressure: 1 }])[0]?.width // 6
  ```

- **See also**

  [InkSample](./ink.md#ink-sample) · [BrushOptions](./ink.md#brush-options) · [StrokePoint](./ink.md#stroke-point) · [Package guide](../packages/ink.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/ink/src/core.ts)

## getStrokeOutline() {#get-stroke-outline}

Build a polygon with round caps and round joins.

- **Import** `one-touch/ink`, `@one-touch/ink`

- **Type**

  ```ts
  function getStrokeOutline(stroke: readonly StrokePoint[]): Point[]
  ```

- **Parameters**

  - `stroke` — Timed centerline with diameters.

- **Returns**

  Vertices for a closed, nonzero fill.

- **Example**

  ```ts
  import { getStrokeOutline } from '@one-touch/ink'
  getStrokeOutline([{ x: 0, y: 0, time: 0, width: 4 }]) // disk
  ```

- **See also**

  [StrokePoint](./ink.md#stroke-point) · [Point](./math-geometry.md#point) · [Package guide](../packages/ink.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/ink/src/core.ts)

## hitTestStroke() {#hit-test-stroke}

Test a circular eraser against the filled outline and its boundary.

- **Import** `one-touch/ink`, `@one-touch/ink`

- **Type**

  ```ts
  function hitTestStroke(
    stroke: readonly StrokePoint[],
    center: Point,
    radius?: number,
  ): boolean
  ```

- **Parameters**

  - `stroke` — Stroke to test.
  - `center` — Eraser center in stroke coordinates.
  - `radius` — Nonnegative eraser radius in scene units.

- **Returns**

  Whether the eraser touches or overlaps the stroke. An empty stroke never matches.

- **Example**

  ```ts
  import { hitTestStroke } from '@one-touch/ink'
  hitTestStroke([{ x: 0, y: 0, time: 0, width: 4 }], { x: 3, y: 0 }, 1) // true
  ```

- **See also**

  [StrokePoint](./ink.md#stroke-point) · [Point](./math-geometry.md#point) · [Package guide](../packages/ink.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/ink/src/core.ts)

## replayStroke() {#replay-stroke}

Replay a stroke up to an interpolated pen position.

- **Import** `one-touch/ink`, `@one-touch/ink`

- **Type**

  ```ts
  function replayStroke(
    stroke: readonly StrokePoint[],
    elapsed: number,
  ): StrokePoint[]
  ```

- **Parameters**

  - `stroke` — Completed centerline.
  - `elapsed` — Nonnegative milliseconds since the first sample.

- **Returns**

  Samples through the requested time, interpolating position and width between samples.

- **Example**

  ```ts
  import { replayStroke } from '@one-touch/ink'
  replayStroke([{ x: 0, y: 0, time: 30, width: 2 }], 0) // first point
  ```

- **See also**

  [StrokePoint](./ink.md#stroke-point) · [Package guide](../packages/ink.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/ink/src/core.ts)

## InkSample {#ink-sample}

A pen observation in local coordinates.

- **Import** `one-touch/ink`, `@one-touch/ink`

- **Type**

  ```ts
  interface InkSample extends Point {
    readonly time: number
    readonly pressure?: number
  }
  ```

- **Members**

  - `time` Nondecreasing timestamp in milliseconds.
  - `pressure` Normalized pen pressure between zero and one.

- **Example**

  ```ts
  import type { InkSample } from 'one-touch/ink'

  const sample: InkSample = { x: 2, y: 4, time: 0, pressure: 0.4 }
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Package guide](../packages/ink.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/ink/src/core.ts)

## StrokePoint {#stroke-point}

Filtered centerline sample with a resolved diameter.

- **Import** `one-touch/ink`, `@one-touch/ink`

- **Type**

  ```ts
  interface StrokePoint extends Point {
    readonly time: number
    readonly width: number
  }
  ```

- **Members**

  - `time` Original timestamp in milliseconds.
  - `width` Nonnegative diameter in scene units.

- **Example**

  ```ts
  import type { StrokePoint } from 'one-touch/ink'

  const radius = (point: StrokePoint) => point.width / 2
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Package guide](../packages/ink.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/ink/src/core.ts)

## BrushOptions {#brush-options}

Width response and centerline processing.

- **Import** `one-touch/ink`, `@one-touch/ink`

- **Type**

  ```ts
  interface BrushOptions {
    readonly minWidth?: number
    readonly maxWidth?: number
    readonly speedScale?: number
    readonly taper?: number
    readonly smooth?: boolean
  }
  ```

- **Members**

  - `minWidth` Minimum diameter before tapering.
  - `maxWidth` Maximum diameter.
  - `speedScale` Positive half-response speed in units/ms.
  - `taper` Distance to fade in and out at the stroke ends.
  - `smooth` Apply a triangular position filter.

- **Example**

  ```ts
  import type { BrushOptions } from 'one-touch/ink'

  const brush: BrushOptions = { minWidth: 1, maxWidth: 8, smooth: true }
  ```

- **See also**

  [Package guide](../packages/ink.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/ink/src/core.ts)
