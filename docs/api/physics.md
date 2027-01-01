---
outline: 2
pageClass: api-detail
---

# Inertia & friction {#overview}

## createDecay() {#create-decay}

Sample exponential inertia from release.

- **Import** `one-touch/physics`, `@one-touch/physics`

- **Type**

  ```ts
  function createDecay(
    from: number,
    velocity: number,
    options?: DecayOptions,
  ): (time: number) => MotionState
  ```

- **Parameters**

  - `from` — Release position.
  - `velocity` — Initial units per millisecond.
  - `options` — Positive friction and speed threshold.

- **Returns**

  A function of elapsed milliseconds.

- **Example**

  ```ts
  import { createDecay } from 'one-touch/physics'
  const state = createDecay(0, 1)(100) // state.value ≈ 78.69
  ```

- **See also**

  [DecayOptions](./physics.md#decay-options) · [MotionState](./physics.md#motion-state) · [Package guide](../packages/physics.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/core.ts)

## getDecayTarget() {#get-decay-target}

Predict the exact resting position of free decay.

- **Import** `one-touch/physics`, `@one-touch/physics`

- **Type**

  ```ts
  function getDecayTarget(
    from: number,
    velocity: number,
    options?: DecayOptions,
  ): number
  ```

- **Parameters**

  - `from` — Release position.
  - `velocity` — Signed units per millisecond.
  - `options` — Decay rate and stop speed.

- **Returns**

  Position at the stopping threshold.

- **Example**

  ```ts
  import { getDecayTarget } from 'one-touch/physics'
  getDecayTarget(0, 1) // 198
  ```

- **See also**

  [DecayOptions](./physics.md#decay-options) · [Package guide](../packages/physics.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/inertia.ts)

## createInertia() {#create-inertia}

Coast freely or spring to a boundary or snap target.

- **Import** `one-touch/physics`, `@one-touch/physics`

- **Type**

  ```ts
  function createInertia(
    from: number,
    velocity: number,
    options?: InertiaOptions,
  ): (time: number) => MotionState
  ```

- **Parameters**

  - `from` — Release position.
  - `velocity` — Signed units per millisecond.
  - `options` — Decay settings, independent bounds and snap targets.

- **Returns**

  A sampler accepting elapsed milliseconds since release.

- **Example**

  ```ts
  import { createInertia } from 'one-touch/physics'
  const sample = createInertia(120, 1.2, {
    min: 0,
    max: 600,
    snapPoints: [0, 200, 400, 600],
  })
  sample(2000).value // 400
  ```

- **See also**

  [InertiaOptions](./physics.md#inertia-options) · [MotionState](./physics.md#motion-state) · [Package guide](../packages/physics.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/inertia.ts)

## createFriction() {#create-friction}

Apply a constant opposing acceleration until rest.

- **Import** `one-touch/physics`, `@one-touch/physics`

- **Type**

  ```ts
  function createFriction(
    from: number,
    velocity: number,
    deceleration: number,
  ): (time: number) => MotionState
  ```

- **Parameters**

  - `from` — Release position.
  - `velocity` — Signed units/ms.
  - `deceleration` — Positive units/ms².

- **Returns**

  A sampler of milliseconds since release.

- **Example**

  ```ts
  import { createFriction } from 'one-touch/physics'
  createFriction(0, 2, 0.01)(200).value // 200
  ```

- **See also**

  [MotionState](./physics.md#motion-state) · [Package guide](../packages/physics.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/motion.ts)

## createBounce() {#create-bounce}

Reflect one-dimensional motion at two walls.

- **Import** `one-touch/physics`, `@one-touch/physics`

- **Type**

  ```ts
  function createBounce(
    from: number,
    velocity: number,
    options: BounceOptions,
  ): (time: number) => MotionState
  ```

- **Parameters**

  - `from` — Initial position inside the interval.
  - `velocity` — Signed units/ms.
  - `options` — Distinct walls and collision response.

- **Returns**

  A sampler of elapsed milliseconds, including post-impact velocity at contact.

- **Example**

  ```ts
  import { createBounce } from 'one-touch/physics'
  createBounce(0, 1, { min: 0, max: 10 })(10).velocity // -0.5
  ```

- **See also**

  [BounceOptions](./physics.md#bounce-options) · [MotionState](./physics.md#motion-state) · [Package guide](../packages/physics.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/motion.ts)

## DecayOptions {#decay-options}

Exponential velocity decay.

- **Import** `one-touch/physics`, `@one-touch/physics`

- **Type**

  ```ts
  interface DecayOptions {
    readonly friction?: number
    readonly restSpeed?: number
  }
  ```

- **Members**

  - `friction` Decay rate per millisecond.
  - `restSpeed` Positive stopping speed in units per millisecond.

- **Example**

  ```ts
  import type { DecayOptions } from 'one-touch/physics'

  const options: DecayOptions = { friction: 0.005, restSpeed: 0.01 }
  ```

- **See also**

  [Package guide](../packages/physics.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/types.ts)

## InertiaOptions {#inertia-options}

Release constraints in the same units as the decay position.

- **Import** `one-touch/physics`, `@one-touch/physics`

- **Type**

  ```ts
  interface InertiaOptions extends DecayOptions {
    readonly min?: number
    readonly max?: number
    readonly snapPoints?: readonly number[]
  }
  ```

- **Members**

  - `min` Inclusive lower bound. Omit for unrestricted travel below.
  - `max` Inclusive upper bound. Omit for unrestricted travel above.
  - `snapPoints` Nonempty targets in tie-breaking order, selected before clamping.

- **Example**

  ```ts
  import type { InertiaOptions } from 'one-touch/physics'

  const options: InertiaOptions = {
    min: 0,
    max: 200,
    snapPoints: [0, 100, 200],
  }
  ```

- **See also**

  [DecayOptions](./physics.md#decay-options) · [Package guide](../packages/physics.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/types.ts)

## BounceOptions {#bounce-options}

Collision limits and retained speed per impact.

- **Import** `one-touch/physics`, `@one-touch/physics`

- **Type**

  ```ts
  interface BounceOptions {
    readonly min: number
    readonly max: number
    readonly restitution?: number
    readonly restSpeed?: number
  }
  ```

- **Members**

  - `min` Lower wall in local units.
  - `max` Upper wall in local units.
  - `restitution` Speed fraction retained at each impact, from zero to one.
  - `restSpeed` Stop at a wall when outgoing speed reaches this many units/ms.

- **Example**

  ```ts
  import type { BounceOptions } from 'one-touch/physics'

  const options: BounceOptions = { min: 0, max: 300, restitution: 0.6 }
  ```

- **See also**

  [Package guide](../packages/physics.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/types.ts)

## MotionState {#motion-state}

Scalar motion at a sampled time.

- **Import** `one-touch/physics`, `@one-touch/physics`

- **Type**

  ```ts
  interface MotionState {
    readonly value: number
    readonly velocity: number
    readonly isDone: boolean
  }
  ```

- **Members**

  - `value` Position in input units.
  - `velocity` Speed with sign, in units per millisecond.
  - `isDone` Whether the application can stop sampling.

- **Example**

  ```ts
  import type { MotionState } from 'one-touch/physics'

  const render = (state: MotionState) => state.value
  ```

- **See also**

  [Package guide](../packages/physics.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/types.ts)
