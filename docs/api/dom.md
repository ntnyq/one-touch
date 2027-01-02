---
outline: 2
pageClass: api-detail
---

# Browser input {#overview}

## bindGesture() {#bind-gesture}

Bind one session to a browser element using exactly one input source.

- **Import** `one-touch/dom`, `@one-touch/dom`

- **Type**

  ```ts
  function bindGesture(
    target: GestureTarget,
    gesture: GestureInstance,
    options?: BindGestureOptions,
  ): () => void
  ```

- **Parameters**

  - `target` — Element receiving pointer or touch events.
  - `gesture` — Caller-owned session, reset silently on unbind.
  - `options` — Optional browser scrolling policy.

- **Returns**

  Idempotent cleanup function. Destroy the session separately on unmount.

  The binding applies `pointerCancel` when a pen moves with `buttons: 0` after reporting a pressed button, or emits `pointerout` with `buttons: 0` and no `relatedTarget`. Crossing between elements or consistently reporting zero buttons on moves does not trigger this check.

- **Example**

  ```ts
  import { createGesture } from 'one-touch'
  import { bindGesture } from 'one-touch/dom'
  const gesture = createGesture({ only: ['pan'], pan: { axis: 'x' } })
  const unbind = bindGesture(document.body, gesture, { touchAction: 'compute' })
  try {
    unbind()
  } finally {
    gesture.destroy()
  }
  ```

- **See also**

  [GestureTarget](./dom-types.md#gesture-target) · [BindGestureOptions](./dom-types.md#bind-gesture-options) · [Package guide](../packages/dom.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/dom/src/core.ts)

## bindWheel() {#bind-wheel}

Listen for native wheel deltas with passive scrolling by default.

- **Import** `one-touch/dom`, `@one-touch/dom`

- **Type**

  ```ts
  function bindWheel(
    target: GestureTarget,
    listener: (event: WheelSample) => void,
    options?: WheelOptions,
  ): () => void
  ```

- **Parameters**

  - `target` — Element receiving wheel events.
  - `listener` — Read deltaMode before interpreting deltaX and deltaY.
  - `options` — Wheel listener policy.

- **Returns**

  A listener cleanup function.

- **Example**

  ```ts
  import { bindWheel } from 'one-touch/dom'
  const stop = bindWheel(document.body, event => console.log(event.deltaY))
  stop()
  ```

- **See also**

  [GestureTarget](./dom-types.md#gesture-target) · [WheelSample](./dom-types.md#wheel-sample) · [WheelOptions](./dom-types.md#wheel-options) · [Package guide](../packages/dom.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/dom/src/desktop.ts)

## bindTrackpad() {#bind-trackpad}

Interpret wheel scrolling and Ctrl+wheel pinch gestures without inferring hardware.

- **Import** `one-touch/dom`, `@one-touch/dom`

- **Type**

  ```ts
  function bindTrackpad(
    target: GestureTarget,
    listener: (sample: TrackpadSample, event: WheelSample) => void,
    options?: WheelOptions,
  ): () => void
  ```

- **Parameters**

  - `target` — Viewport element.
  - `listener` — Receives normalized motion and the original event.
  - `options` — Forwarded to the underlying wheel listener.

- **Returns**

  Cleanup for this independent wheel listener.

- **Example**

  ```ts
  import { bindTrackpad } from 'one-touch/dom'
  const stop = bindTrackpad(document.body, sample => console.log(sample.scale))
  stop()
  ```

- **See also**

  [GestureTarget](./dom-types.md#gesture-target) · [TrackpadSample](./dom-types.md#trackpad-sample) · [WheelSample](./dom-types.md#wheel-sample) · [WheelOptions](./dom-types.md#wheel-options) · [Package guide](../packages/dom.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/dom/src/desktop.ts)

## bindHover() {#bind-hover}

Observe mouse and pen proximity without creating touch sessions.

- **Import** `one-touch/dom`, `@one-touch/dom`

- **Type**

  ```ts
  function bindHover(
    target: GestureTarget,
    listener: (isInside: boolean, event: HoverSample) => void,
  ): () => void
  ```

- **Parameters**

  - `target` — Element to observe.
  - `listener` — Receives entry and exit state and viewport coordinates.

- **Returns**

  A listener cleanup function.

- **Example**

  ```ts
  import { bindHover } from 'one-touch/dom'
  const stop = bindHover(document.body, isInside => console.log(isInside))
  stop()
  ```

- **See also**

  [GestureTarget](./dom-types.md#gesture-target) · [HoverSample](./dom-types.md#hover-sample) · [Package guide](../packages/dom.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/dom/src/desktop.ts)

## bindKeyboard() {#bind-keyboard}

Bind unmodified key presses directly on a focusable control. Leave Tab, editing, composition, disabled controls and descendant events to the host.

- **Import** `one-touch/dom`, `@one-touch/dom`

- **Type**

  ```ts
  function bindKeyboard(
    target: GestureTarget,
    handle: (key: string, repeat: boolean) => boolean,
  ): () => void
  ```

- **Parameters**

  - `target` — Control with a name and focus behavior supplied by the caller.
  - `handle` — Return true to consume the key and prevent its default action.

- **Returns**

  Idempotent listener cleanup.

- **Example**

  ```ts
  import { bindKeyboard } from '@one-touch/dom'
  const control = document.createElement('button')
  const detach = bindKeyboard(control, key => {
    if (key !== 'ArrowRight') return false
    control.scrollBy(10, 0)
    return true
  })
  detach()
  ```

- **See also**

  [GestureTarget](./dom-types.md#gesture-target) · [Package guide](../packages/dom.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/dom/src/keyboard.ts)

## consumeScroll() {#consume-scroll}

Scroll an LTR container along the dominant finger axis and return consumed finger displacement for createNestedGesture. Suppress cross-axis jitter while scrolling. Leave a perpendicular drag to the next candidate.

- **Import** `one-touch/dom`, `@one-touch/dom`

- **Type**

  ```ts
  function consumeScroll(
    element: {
      scrollLeft: number
      scrollTop: number
      readonly scrollWidth: number
      readonly scrollHeight: number
      readonly clientWidth: number
      readonly clientHeight: number
    },
    delta: Point,
    axis?: keyof Point,
  ): Point
  ```

- **Parameters**

  - `element` — Synchronously scrolling element with nonnegative offsets.
  - `delta` — Finger movement in CSS pixels.
  - `axis` — Optional allowed direction. Omit to follow the dominant axis.

- **Returns**

  Signed displacement including suppressed cross-axis movement.

- **Example**

  ```ts
  import { consumeScroll } from 'one-touch/dom'
  consumeScroll(document.documentElement, { x: 0, y: -20 }, 'y')
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Package guide](../packages/dom.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/dom/src/scroll.ts)

## createAutoScroll() {#create-auto-scroll}

Drive scroll frames from the latest client coordinates, including stationary holds.

- **Import** `one-touch/dom`, `@one-touch/dom`

- **Type**

  ```ts
  function createAutoScroll(options: AutoScrollOptions): {
    update: (client: Point) => void
    stop: () => void
    destroy: () => void
  }
  ```

- **Parameters**

  - `options` — Container, optional ancestors, velocity and notification.

- **Returns**

  Update during a drag, stop on release or cancellation and destroy on unmount.

- **Example**

  ```ts
  import { createAutoScroll } from 'one-touch/dom'
  const scroll = createAutoScroll({
    container: document.documentElement,
    axis: 'y',
  })
  scroll.update({ x: 10, y: 5 })
  scroll.stop()
  scroll.destroy()
  ```

- **See also**

  [AutoScrollOptions](./dom-types.md#auto-scroll-options) · [Point](./math-geometry.md#point) · [Package guide](../packages/dom.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/dom/src/autoScroll.ts)
