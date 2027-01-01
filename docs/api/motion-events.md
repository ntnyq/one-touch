---
outline: 2
pageClass: api-detail
---

# Motion events {#overview}

## MotionEvent {#motion-event}

Contact center motion in input coordinates.

- **Import** `one-touch`, `one-touch/plugin`, `one-touch/recognizers`, `@one-touch/plugin`, `@one-touch/recognizers`

- **Type**

  ```ts
  interface MotionEvent<TRaw = unknown> extends GestureFrame<TRaw> {
    readonly delta: Point
    readonly movement: Point
    readonly velocity: Point
    readonly instantaneousVelocity: Point
    readonly releaseVelocity: Point
    readonly speed: number
    readonly direction: Direction
  }
  ```

- **Members**

  - `delta` Displacement since the previous frame.
  - `movement` Displacement since recognition tracking began.
  - `velocity` Average velocity since recognition tracking began in input units per millisecond.
  - `instantaneousVelocity` Latest frame velocity in input units per millisecond.
  - `releaseVelocity` Smoothed velocity for inertia in input units per millisecond.
  - `speed` Magnitude of instantaneousVelocity.
  - `direction` Direction of the latest frame delta.

- **Example**

  ```ts
  import type { MotionEvent } from 'one-touch'

  const displacement = (event: MotionEvent) => event.movement
  ```

- **See also**

  [GestureFrame](./core.md#gesture-frame) · [Point](./math-geometry.md#point) · [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/events.ts)

## PinchEvent {#pinch-event}

Scale relative to the current pair's initial separation.

- **Import** `one-touch`, `one-touch/plugin`, `one-touch/recognizers`, `@one-touch/plugin`, `@one-touch/recognizers`

- **Type**

  ```ts
  interface PinchEvent<TRaw = unknown> extends GestureFrame<TRaw> {
    readonly scale: number
    readonly deltaScale: number
  }
  ```

- **Members**

  - `scale` Accumulated scale factor, initially one.
  - `deltaScale` Factor since the previous frame.

- **Example**

  ```ts
  import type { PinchEvent } from 'one-touch'

  const zoom = (event: PinchEvent) => event.scale
  ```

- **See also**

  [GestureFrame](./core.md#gesture-frame) · [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/events.ts)

## RotateEvent {#rotate-event}

Clockwise rotation in screen coordinates.

- **Import** `one-touch`, `one-touch/plugin`, `one-touch/recognizers`, `@one-touch/plugin`, `@one-touch/recognizers`

- **Type**

  ```ts
  interface RotateEvent<TRaw = unknown> extends GestureFrame<TRaw> {
    readonly rotation: number
    readonly deltaRotation: number
  }
  ```

- **Members**

  - `rotation` Accumulated degrees including complete turns.
  - `deltaRotation` Shortest signed angle since the previous frame in degrees.

- **Example**

  ```ts
  import type { RotateEvent } from 'one-touch'

  const turn = (event: RotateEvent) => event.deltaRotation
  ```

- **See also**

  [GestureFrame](./core.md#gesture-frame) · [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/events.ts)

## TwoFingerPanEvent {#two-finger-pan-event}

Center motion for one uninterrupted pair of contacts.

- **Import** `one-touch`, `one-touch/plugin`, `one-touch/recognizers`, `@one-touch/plugin`, `@one-touch/recognizers`

- **Type**

  ```ts
  type TwoFingerPanEvent<TRaw = unknown> = MotionEvent<TRaw>
  ```

- **Example**

  ```ts
  import type { TwoFingerPanEvent } from 'one-touch'

  const offset = (event: TwoFingerPanEvent) => event.delta
  ```

- **See also**

  [MotionEvent](./motion-events.md#motion-event) · [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/events.ts)

## TransformEvent {#transform-event}

Combined motion with a stable mapping across contact changes.

- **Import** `one-touch`, `one-touch/plugin`, `one-touch/recognizers`, `@one-touch/plugin`, `@one-touch/recognizers`

- **Type**

  ```ts
  interface TransformEvent<TRaw = unknown>
    extends MotionEvent<TRaw>, PinchEvent<TRaw>, RotateEvent<TRaw> {
    readonly translation: Point
    readonly matrix: Matrix
  }
  ```

- **Members**

  - `translation` Sum of center displacements excluding contact changes, identical to movement.
  - `matrix` Mapping from initial to current input coordinates.

- **Example**

  ```ts
  import type { TransformEvent } from 'one-touch'

  const mapping = (event: TransformEvent) => event.matrix
  ```

- **See also**

  [MotionEvent](./motion-events.md#motion-event) · [PinchEvent](./motion-events.md#pinch-event) · [RotateEvent](./motion-events.md#rotate-event) · [Point](./math-geometry.md#point) · [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/events.ts)
