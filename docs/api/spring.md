---
outline: 2
pageClass: api-detail
---

# Springs & interpolation {#overview}

## createSpring() {#create-spring}

Sample a critically damped return to a target.

- **Import** `one-touch/physics`, `@one-touch/physics`

- **Type**

  ```ts
  function createSpring(
    from: number,
    to: number,
    options?: SpringOptions,
  ): (time: number) => MotionState
  ```

- **Parameters**

  - `from` — Initial position.
  - `to` — Rest position.
  - `options` — Initial speed and convergence settings.

- **Returns**

  A function of elapsed milliseconds.

- **Example**

  ```ts
  import { createSpring } from 'one-touch/physics'
  const state = createSpring(110, 100)(1000) // state.value === 100
  ```

- **See also**

  [SpringOptions](./spring.md#spring-options) · [MotionState](./physics.md#motion-state) · [Package guide](../packages/physics.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/core.ts)

## createSpring2D() {#create-spring2-d}

Sample two critically damped springs on a shared clock.

- **Import** `one-touch/physics`, `@one-touch/physics`

- **Type**

  ```ts
  function createSpring2D(
    from: MotionVector,
    to: MotionVector,
    options?: Spring2DOptions,
  ): (time: number) => {
    value: {
      x: number
      y: number
    }
    velocity: {
      x: number
      y: number
    }
    isDone: boolean
  }
  ```

- **Parameters**

  - `from` — Starting coordinates.
  - `to` — Target coordinates.
  - `options` — Per-axis initial velocity and shared tolerances.

- **Returns**

  Vector position and velocity with completion after both axes settle.

- **Example**

  ```ts
  import { createSpring2D } from 'one-touch/physics'
  createSpring2D({ x: 0, y: 1 }, { x: 4, y: 8 })(2000).value // { x: 4, y: 8 }
  ```

- **See also**

  [MotionVector](./spring.md#motion-vector) · [Spring2DOptions](./spring.md#spring2-d-options) · [Package guide](../packages/physics.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/core.ts)

## createTween() {#create-tween}

Sample a duration-based interpolation with optional easing.

- **Import** `one-touch/physics`, `@one-touch/physics`

- **Type**

  ```ts
  function createTween(
    from: number,
    to: number,
    options: TweenOptions,
  ): (time: number) => MotionState
  ```

- **Parameters**

  - `from` — Initial position.
  - `to` — Final position.
  - `options` — Duration and optional pure easing function.

- **Returns**

  A sampler with velocity in units per millisecond.

- **Example**

  ```ts
  import { createTween } from 'one-touch/physics'
  createTween(0, 10, { duration: 100 })(50).value // 5
  ```

- **See also**

  [TweenOptions](./spring.md#tween-options) · [MotionState](./physics.md#motion-state) · [Package guide](../packages/physics.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/core.ts)

## createFollow() {#create-follow}

Smooth a changing target with exponential response.

- **Import** `one-touch/physics`, `@one-touch/physics`

- **Type**

  ```ts
  function createFollow(
    from: number,
    halfLife: number,
  ): (target: number, deltaMs: number) => number
  ```

- **Parameters**

  - `from` — Initial position.
  - `halfLife` — Positive milliseconds to halve the gap.

- **Returns**

  A stateful step accepting target and milliseconds since the previous step.

- **Example**

  ```ts
  import { createFollow } from 'one-touch/physics'
  createFollow(0, 50)(10, 50) // 5
  ```

- **See also**

  [Package guide](../packages/physics.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/motion.ts)

## SpringOptions {#spring-options}

Critically damped spring.

- **Import** `one-touch/physics`, `@one-touch/physics`

- **Type**

  ```ts
  interface SpringOptions {
    readonly velocity?: number
    readonly frequency?: number
    readonly restSpeed?: number
    readonly restDistance?: number
  }
  ```

- **Members**

  - `velocity` Initial velocity in units per millisecond.
  - `frequency` Angular frequency in radians per millisecond.
  - `restSpeed` Positive speed tolerance in units per millisecond.
  - `restDistance` Positive distance tolerance in input units.

- **Example**

  ```ts
  import type { SpringOptions } from 'one-touch/physics'

  const options: SpringOptions = { frequency: 0.02, velocity: 0.1 }
  ```

- **See also**

  [Package guide](../packages/physics.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/types.ts)

## Spring2DOptions {#spring2-d-options}

Shared spring settings with independent initial speeds.

- **Import** `one-touch/physics`, `@one-touch/physics`

- **Type**

  ```ts
  interface Spring2DOptions extends Omit<SpringOptions, 'velocity'> {
    readonly velocity?: MotionVector
  }
  ```

- **Members**

  - `velocity` Initial velocities in units per millisecond.

- **Example**

  ```ts
  import type { Spring2DOptions } from 'one-touch/physics'

  const options: Spring2DOptions = { velocity: { x: 0.3, y: 0 } }
  ```

- **See also**

  [SpringOptions](./spring.md#spring-options) · [MotionVector](./spring.md#motion-vector) · [Package guide](../packages/physics.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/types.ts)

## TweenOptions {#tween-options}

Time-based scalar interpolation.

- **Import** `one-touch/physics`, `@one-touch/physics`

- **Type**

  ```ts
  interface TweenOptions {
    readonly duration: number
    readonly easing?: (progress: number) => number
  }
  ```

- **Members**

  - `duration` Finite duration in milliseconds. Zero completes immediately.
  - `easing` Map normalized progress to a finite fraction, preserving zero and one.

- **Example**

  ```ts
  import type { TweenOptions } from 'one-touch/physics'

  const options: TweenOptions = { duration: 300, easing: t => t * t }
  ```

- **See also**

  [Package guide](../packages/physics.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/types.ts)

## MotionVector {#motion-vector}

Position or velocity in two dimensions.

- **Import** `one-touch/physics`, `@one-touch/physics`

- **Type**

  ```ts
  interface MotionVector {
    readonly x: number
    readonly y: number
  }
  ```

- **Members**

  - `x` Horizontal component.
  - `y` Vertical component.

- **Example**

  ```ts
  import type { MotionVector } from 'one-touch/physics'

  const velocity: MotionVector = { x: 0.2, y: -0.1 }
  ```

- **See also**

  [Package guide](../packages/physics.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/types.ts)
