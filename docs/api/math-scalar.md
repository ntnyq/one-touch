---
outline: 2
pageClass: api-detail
---

# Interpolation & angles {#overview}

## lerp() {#lerp}

Interpolate or extrapolate linearly.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

  ```ts
  function lerp(start: number, end: number, t: number): number
  ```

- **Parameters**

  - `start` — Value at zero.
  - `end` — Value at one.
  - `t` — Unclamped progress.

- **Returns**

  Mapped value.

- **Example**

  ```ts
  import { lerp } from 'one-touch/math'
  lerp(10, 20, 0.5) // 15
  ```

- **See also**

  [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/scalar.ts)

## inverseLerp() {#inverse-lerp}

Find progress in a directed interval.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

  ```ts
  function inverseLerp(start: number, end: number, value: number): number
  ```

- **Parameters**

  - `start` — First endpoint.
  - `end` — Second endpoint.
  - `value` — Position on the same axis.

- **Returns**

  Unclamped progress, or zero for equal endpoints.

- **Example**

  ```ts
  import { inverseLerp } from 'one-touch/math'
  inverseLerp(10, 0, 8) // 0.2
  ```

- **See also**

  [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/scalar.ts)

## mapRange() {#map-range}

Transfer progress between directed intervals.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

  ```ts
  function mapRange(
    value: number,
    inStart: number,
    inEnd: number,
    outStart: number,
    outEnd: number,
  ): number
  ```

- **Parameters**

  - `value` — Input position.
  - `inStart` — Input start.
  - `inEnd` — Input end.
  - `outStart` — Output start.
  - `outEnd` — Output end.

- **Returns**

  Extrapolated value, or outStart for a collapsed input.

- **Example**

  ```ts
  import { mapRange } from 'one-touch/math'
  mapRange(25, 0, 100, 0, 1) // 0.25
  ```

- **See also**

  [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/scalar.ts)

## normalizeAngle() {#normalize-angle}

Wrap a clockwise angle to a signed half turn.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

  ```ts
  function normalizeAngle(angle: number): number
  ```

- **Parameters**

  - `angle` — Degrees including completed turns.

- **Returns**

  Degrees in [-180, 180).

- **Example**

  ```ts
  import { normalizeAngle } from 'one-touch/math'
  normalizeAngle(270) // -90
  ```

- **See also**

  [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/scalar.ts)

## getAngleDelta() {#get-angle-delta}

Measure the shortest signed turn.

- **Import** `one-touch/math`, `@one-touch/math`

- **Type**

  ```ts
  function getAngleDelta(from: number, to: number): number
  ```

- **Parameters**

  - `from` — Previous angle in degrees.
  - `to` — Next angle in degrees.

- **Returns**

  Clockwise degrees in [-180, 180).

- **Example**

  ```ts
  import { getAngleDelta } from 'one-touch/math'
  getAngleDelta(179, -179) // 2
  ```

- **See also**

  [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/scalar.ts)

## TURN_DEGREES {#turn-degrees}

Angular distances used for conversions and signed rotation in degrees.

- **Import** `@one-touch/math`

- **Type**

  ```ts
  const TURN_DEGREES: {
    readonly half: 180
    readonly full: 360
  }
  ```

- **Example**

  ```ts
  import { TURN_DEGREES } from '@one-touch/math'

  console.log(TURN_DEGREES.full)
  ```

- **See also**

  [Package guide](../packages/math.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/constants.ts)
