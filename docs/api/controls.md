---
outline: 2
pageClass: api-detail
---

# Sliders & joysticks {#overview}

## createRange() {#create-range}

Move one slider thumb without crossing its neighbor.

- **Import** `one-touch/interactions`, `@one-touch/interactions`

- **Type**

  ```ts
  function createRange(options: RangeOptions): {
    (value: number, progress: number): number
    (
      value: readonly [number, number],
      progress: number,
      thumb: 0 | 1,
    ): [number, number]
  }
  ```

- **Parameters**

  - `options` — Finite bounds and optional increment.

- **Returns**

  A calculator taking a value or ordered pair, normalized track position and optional thumb index.

- **Example**

  ```ts
  import { createRange } from 'one-touch/interactions'
  createRange({ min: 0, max: 10 })([2, 8], 0.9, 0) // [8,8]
  ```

- **See also**

  [RangeOptions](./controls.md#range-options) · [Package guide](../packages/interactions.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/controls.ts)

## createJoystick() {#create-joystick}

Map a circular drag to directional input.

- **Import** `one-touch/interactions`, `@one-touch/interactions`

- **Type**

  ```ts
  function createJoystick(options: JoystickOptions): (
    center: Point,
    pointer: Point,
  ) => {
    strength: number
    angle: number
    vector: {
      x: number
      y: number
    }
  }
  ```

- **Parameters**

  - `options` — Radius and inactive inner distance.

- **Returns**

  A calculator taking center and pointer, returning normalized vector, strength and clockwise degrees.

- **Example**

  ```ts
  import { createJoystick } from 'one-touch/interactions'
  createJoystick({ radius: 10 })({ x: 0, y: 0 }, { x: 0, y: 20 }).angle // 90
  ```

- **See also**

  [JoystickOptions](./controls.md#joystick-options) · [Point](./math-geometry.md#point) · [Package guide](../packages/interactions.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/controls.ts)

## RangeOptions {#range-options}

Inclusive slider bounds.

- **Import** `one-touch/interactions`, `@one-touch/interactions`

- **Type**

  ```ts
  interface RangeOptions {
    readonly min: number
    readonly max: number
    readonly step?: number
  }
  ```

- **Members**

  - `min` Value at the beginning of the track.
  - `max` Value at the end of the track.
  - `step` Increment from min, zero for continuous movement.

- **Example**

  ```ts
  import type { RangeOptions } from 'one-touch/interactions'

  const options: RangeOptions = { min: 0, max: 100, step: 5 }
  ```

- **See also**

  [Package guide](../packages/interactions.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/types.ts)

## JoystickOptions {#joystick-options}

Circular control in local coordinates.

- **Import** `one-touch/interactions`, `@one-touch/interactions`

- **Type**

  ```ts
  interface JoystickOptions {
    readonly radius: number
    readonly deadZone?: number
  }
  ```

- **Members**

  - `radius` Maximum displacement in local units.
  - `deadZone` Inactive radius in the same units, strictly below radius.

- **Example**

  ```ts
  import type { JoystickOptions } from 'one-touch/interactions'

  const options: JoystickOptions = { radius: 60, deadZone: 4 }
  ```

- **See also**

  [Package guide](../packages/interactions.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/types.ts)
