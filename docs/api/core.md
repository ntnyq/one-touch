---
outline: 2
pageClass: api-detail
---

# Input & sessions {#overview}

## createSession() {#create-session}

Create a session from the first contact until all contacts lift or input is cancelled.

- **Import** `one-touch/core`, `@one-touch/core`

- **Type**

  ```ts
  function createSession<TRaw = unknown>(
    options?: CoreGestureOptions<TRaw>,
  ): {
    feed: (input: GestureInput<TRaw>) => GestureFrame<TRaw> | undefined
    cancel: () => void
    getState: () => GestureFrame<TRaw> | undefined
    reset(): void
    disable(): void
    enable(): void
    destroy(): void
  }
  ```

- **Parameters**

  - `options` — Coordinate mapping and input subscription for this instance.

- **Returns**

  Session input and lifecycle methods. For built-in recognizers use [createGesture() from the root entry](./basic.md#create-gesture).

- **Example**

  ```ts
  import { createSession, INPUT_TYPE } from 'one-touch/core'
  const gesture = createSession({ onInput: frame => console.log(frame.center) })
  const point = { id: 0, x: 10, y: 20 }
  gesture.feed({
    type: INPUT_TYPE.start,
    timeStamp: 0,
    points: [point],
    changedPoints: [point],
  })
  gesture.destroy()
  ```

- **See also**

  [CoreGestureOptions](./core.md#core-gesture-options) · [GestureInput](./core.md#gesture-input) · [GestureFrame](./core.md#gesture-frame) · [Package guide](../packages/core.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/core/src/core.ts)

## normalizeTouch() {#normalize-touch}

Normalize platform input in viewport coordinates.

- **Import** `one-touch`, `one-touch/core`, `@one-touch/core`

- **Type**

  ```ts
  function normalizeTouch<TRaw extends TouchEventLike>(
    type: InputType,
    event: TRaw,
    previous?: readonly TouchPoint[],
  ): GestureInput<TRaw>
  ```

- **Parameters**

  - `type` — Phase supplied by the event handler.
  - `event` — Touch event from one interaction region.
  - `previous` — Previously tracked contacts. Pass an empty array when idle to scope global touch lists to this area.

- **Returns**

  Snapshot retaining the original event. Invalid starts and moves are empty. Invalid terminal samples cancel the session.

- **Example**

  ```ts
  import { INPUT_TYPE, normalizeTouch } from 'one-touch'
  const point = { identifier: 1, clientX: 5, clientY: 10 }
  const input = normalizeTouch(INPUT_TYPE.start, {
    timeStamp: 0,
    touches: [point],
    changedTouches: [point],
  })
  console.log(input.points[0]?.x) // 5
  ```

- **See also**

  [TouchEventLike](./core.md#touch-event-like) · [InputType](./core.md#input-type-union) · [TouchPoint](./core.md#touch-point) · [GestureInput](./core.md#gesture-input) · [Package guide](../packages/core.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/core/src/input/touch.ts)

## INPUT_TYPE {#input-type}

Identify the four phases of touch input.

- **Import** `one-touch`, `one-touch/core`, `@one-touch/core`

- **Type**

  ```ts
  const INPUT_TYPE = {
    start: 'start',
    move: 'move',
    end: 'end',
    cancel: 'cancel',
  } as const

  type InputType = (typeof INPUT_TYPE)[keyof typeof INPUT_TYPE]
  ```

- **Details**

  A contact joins on `start`, changes position on `move` and lifts on `end`. A `cancel` interrupts the session by default.

  An `end` or a scoped `cancel` can leave other fingers on the surface. Check `frame.isLast` to detect the end of the entire session.

- **Example**

  ```ts
  import { createGesture, INPUT_TYPE } from 'one-touch'

  const gesture = createGesture({
    onInput(frame) {
      if (frame.type === INPUT_TYPE.end && frame.isLast) {
        console.log(frame.duration)
      }
    },
  })
  ```

- **See also**

  [GestureFrame](#gesture-frame) · [createGesture()](./basic.md#create-gesture) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/core/src/constants.ts)

## GestureFrame {#gesture-frame}

Read contact state, center and elapsed time after an input update.

- **Import** `one-touch`, `one-touch/core`, `@one-touch/core`

- **Type**

  ```ts
  interface GestureFrame<TRaw = unknown> extends GestureInput<TRaw> {
    readonly duration: number
    readonly center: Point
    readonly isFirst: boolean
    readonly isLast: boolean
  }
  ```

- **Fields**

  | Field      | Meaning                                                                                        |
  | ---------- | ---------------------------------------------------------------------------------------------- |
  | `duration` | Milliseconds since the first contact                                                           |
  | `center`   | Mean position of active contacts, falling back to lifted contacts and then the previous center |
  | `isFirst`  | This frame starts a session                                                                    |
  | `isLast`   | All contacts have lifted or the session was cancelled                                          |

- **Details**

  The inherited `GestureInput` carries the phase, timestamp and contacts. `points` keeps active contacts in arrival order. `changedPoints` includes contacts that just lifted. `TRaw` describes the optional `rawEvent`.

- **Example**

  ```ts
  import type { GestureFrame } from 'one-touch'

  function readCenter(frame: GestureFrame) {
    const { x, y } = frame.center
    return [x, y, frame.duration] as const
  }
  ```

- **See also**

  [INPUT_TYPE](#input-type) · [createGesture()](./basic.md#create-gesture) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/core/src/types.ts)

## GestureInput {#gesture-input}

Touch snapshot in application coordinates.

- **Import** `one-touch`, `one-touch/core`, `@one-touch/core`

- **Type**

  ```ts
  interface GestureInput<TRaw = unknown> {
    readonly type: InputType
    readonly isHandoff?: boolean
    readonly timeStamp: number
    readonly points: readonly TouchPoint[]
    readonly changedPoints: readonly TouchPoint[]
    readonly rawEvent?: TRaw
  }
  ```

- **Members**

  - `type` Current input phase.
  - `isHandoff` Synthetic start continuing a drag from another manager. Skip tap and hold recognition.
  - `timeStamp` Timestamp in milliseconds on a shared clock.
  - `points` All contacts still active after the change.
  - `changedPoints` Changed contacts, including those just lifted.
  - `rawEvent` Original event retained by the adapter.

- **Example**

  ```ts
  import type { GestureInput } from 'one-touch'

  const cancel: GestureInput = {
    type: 'cancel',
    timeStamp: 120,
    points: [],
    changedPoints: [],
  }
  ```

- **See also**

  [InputType](./core.md#input-type-union) · [TouchPoint](./core.md#touch-point) · [Package guide](../packages/core.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/core/src/types.ts)

## GestureInstance {#gesture-instance}

An independent gesture session.

- **Import** `one-touch`, `one-touch/core`, `@one-touch/core`

- **Type**

  ```ts
  type GestureInstance<TRaw = unknown> = ReturnType<typeof createSession<TRaw>>
  ```

- **Example**

  ```ts
  import type { GestureInstance } from 'one-touch'

  const readFrame = (session: GestureInstance) => session.getState()
  ```

- **See also**

  [Package guide](../packages/core.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/core/src/core.ts)

## CoreGestureOptions {#core-gesture-options}

Input subscription for one gesture session.

- **Import** `one-touch`, `one-touch/core`, `@one-touch/core`

- **Type**

  ```ts
  interface CoreGestureOptions<TRaw = unknown> {
    pointerCancel?: 'session' | 'contact'
    mapPoint?: (point: Point) => Point
    onInput?: (frame: GestureFrame<TRaw>) => void
  }
  ```

- **Members**

  - `pointerCancel` defaults to `'session'`. Set `pointerCancel: 'contact'` to retain previously tracked contacts still in `points` and absent from `changedPoints` on a `cancel` frame. A partial cancellation has `isLast: false`. Changes containing only unrelated IDs are ignored. The session ends when no contacts remain, when `changedPoints` is empty or when you call `cancel()`.
  - `mapPoint` Convert viewport coordinates before computing geometry. Identifiers and pressure are preserved. Omit to keep the input coordinate system.
  - `onInput` Called synchronously for each accepted frame, including end and cancel.

- **Example**

  ```ts
  import type { CoreGestureOptions } from 'one-touch'

  const options: CoreGestureOptions = {
    mapPoint: ({ x, y }) => ({ x: x / 2, y: y / 2 }),
  }
  ```

- **See also**

  [Point](./math-geometry.md#point) · [GestureFrame](./core.md#gesture-frame) · [Package guide](../packages/core.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/core/src/types.ts)

## InputType {#input-type-union}

Phase of a touch event.

- **Import** `one-touch`, `one-touch/core`, `@one-touch/core`

- **Type**

  ```ts
  type InputType = (typeof INPUT_TYPE)[keyof typeof INPUT_TYPE]
  ```

- **Example**

  ```ts
  import type { InputType } from 'one-touch'

  const phase: InputType = 'move'
  ```

- **See also**

  [INPUT_TYPE](./core.md#input-type) · [Package guide](../packages/core.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/core/src/types.ts)

## TouchEventLike {#touch-event-like}

Minimal event shape accepting arrays and browser TouchList objects.

- **Import** `one-touch`, `one-touch/core`, `@one-touch/core`

- **Type**

  ```ts
  interface TouchEventLike {
    readonly timeStamp: number
    readonly touches: ArrayLike<ClientTouch>
    readonly changedTouches: ArrayLike<ClientTouch>
  }
  ```

- **Members**

  - `timeStamp` Platform timestamp in milliseconds.
  - `touches` Contacts still touching the screen.
  - `changedTouches` Contacts that triggered this event.

- **Example**

  ```ts
  import type { TouchEventLike } from 'one-touch'

  const release: TouchEventLike = {
    timeStamp: 80,
    touches: [],
    changedTouches: [{ identifier: 1, clientX: 12, clientY: 24 }],
  }
  ```

- **See also**

  [Package guide](../packages/core.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/core/src/input/touch.ts)

## TouchPoint {#touch-point}

A contact tracked by its identifier.

- **Import** `one-touch`, `one-touch/core`, `@one-touch/core`

- **Type**

  ```ts
  interface TouchPoint extends Point {
    readonly id: number
    readonly pressure?: number
    readonly pen?: {
      readonly tiltX: number
      readonly tiltY: number
      readonly twist: number
      readonly tangentialPressure: number
    }
  }
  ```

- **Members**

  - `id` Stable identifier from touch down to lift.
  - `pressure` Pressure reported by the device.
  - `pen` Pen orientation and barrel pressure on stylus samples.

- **Example**

  ```ts
  import type { TouchPoint } from 'one-touch'

  const contact: TouchPoint = { id: 1, x: 32, y: 48, pressure: 0.5 }
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Package guide](../packages/core.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/core/src/types.ts)
