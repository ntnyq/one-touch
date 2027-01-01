---
outline: 2
pageClass: api-detail
---

# Mini programs & games {#overview}

## createTouchHandlers() {#create-touch-handlers}

Forward native or framework touch events to one component's session.

- **Import** `one-touch/miniprogram`, `@one-touch/miniprogram`

- **Type**

  ```ts
  function createTouchHandlers<TRaw>(gesture: GestureInstance<TRaw>): {
    onTouchStart: (
      event: TRaw & TouchEventLike,
    ) => GestureFrame<TRaw> | undefined
    onTouchMove: (
      event: TRaw & TouchEventLike,
    ) => GestureFrame<TRaw> | undefined
    onTouchEnd: (event: TRaw & TouchEventLike) => GestureFrame<TRaw> | undefined
    onTouchCancel: (
      event: TRaw & TouchEventLike,
    ) => GestureFrame<TRaw> | undefined
  }
  ```

- **Parameters**

  - `gesture` — Session owned and destroyed by the component.

- **Returns**

  Stable callbacks suitable for JSX props or individual template bindings.

- **Example**

  ```ts
  import { createGesture } from 'one-touch'
  import { createTouchHandlers } from 'one-touch/miniprogram'
  const gesture = createGesture()
  const handlers = createTouchHandlers(gesture)
  const point = { identifier: 1, clientX: 10, clientY: 5 }
  handlers.onTouchStart({
    timeStamp: 0,
    touches: [point],
    changedTouches: [point],
  })
  gesture.destroy()
  ```

- **See also**

  [TouchEventLike](./core.md#touch-event-like) · [GestureFrame](./core.md#gesture-frame) · [Package guide](../packages/miniprogram.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/miniprogram/src/core.ts)

## bindMiniGame() {#bind-mini-game}

Connect one global mini game input source to a dedicated session.

- **Import** `one-touch/miniprogram`, `@one-touch/miniprogram`

- **Type**

  ```ts
  function bindMiniGame<TRaw>(
    target: MiniGameTarget<TRaw>,
    gesture: GestureInstance<TRaw>,
  ): () => void
  ```

- **Parameters**

  - `target` — Host implementing paired onTouch and offTouch methods.
  - `gesture` — Caller-owned gesture session.

- **Returns**

  Idempotent cleanup that cancels the session and removes its listeners.

- **Example**

  ```ts
  import { createGesture } from 'one-touch'
  import { bindMiniGame, type MiniGameTarget } from 'one-touch/miniprogram'
  declare const wx: MiniGameTarget
  const gesture = createGesture()
  const unbind = bindMiniGame(wx, gesture)
  unbind()
  gesture.destroy()
  ```

- **See also**

  [MiniGameTarget](./miniprogram.md#mini-game-target) · [Package guide](../packages/miniprogram.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/miniprogram/src/game.ts)

## MiniGameTarget {#mini-game-target}

Global touch subscriptions with listener-specific removal.

- **Import** `one-touch/miniprogram`, `@one-touch/miniprogram`

- **Type**

  ```ts
  type MiniGameTarget<TRaw = unknown> = {
    [K in `${'on' | 'off'}Touch${Capitalize<InputType>}`]: (
      listener: (event: TouchEventLike & TRaw) => void,
    ) => void
  }
  ```

- **Example**

  ```ts
  import type { MiniGameTarget } from 'one-touch/miniprogram'

  type StartListener = Parameters<MiniGameTarget['onTouchStart']>[0]
  ```

- **See also**

  [InputType](./core.md#input-type-union) · [TouchEventLike](./core.md#touch-event-like) · [Package guide](../packages/miniprogram.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/miniprogram/src/game.ts)
