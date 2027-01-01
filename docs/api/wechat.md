---
outline: 2
pageClass: api-detail
---

# WeChat components {#overview}

## createGestureBehavior() {#create-gesture-behavior}

Create native Behavior options. Bind all four touch phases to the same surface.

- **Import** `@one-touch/wechat`

- **Type**

  ```ts
  function createGestureBehavior(): {
    properties: {
      disabled: BooleanConstructor
      gestures: ArrayConstructor
      composition: StringConstructor
    }
    observers: {
      'gestures, composition'(this: Host): void
      disabled(this: Host, disabled: boolean): void
    }
    lifetimes: {
      attached(this: Host): void
      detached(this: Host): void
    }
    pageLifetimes: {
      hide(this: Host): void
    }
    methods: {
      replay: typeof replayGestures
      otTouchStart(this: Host, event: TouchEventLike): void
      otTouchMove(this: Host, event: TouchEventLike): void
      otTouchEnd(this: Host, event: TouchEventLike): void
      otTouchCancel(this: Host, event: TouchEventLike): void
      otStopLongPress(): void
    }
  }
  ```

- **Returns**

  Lifecycle hooks and methods shared by the consuming component instances.

- **Example**

  ```ts
  import { createGestureBehavior } from '@one-touch/wechat'
  const behavior = Behavior(createGestureBehavior())
  Component({ behaviors: [behavior] })
  ```

- **See also**

  [TouchEventLike](./core.md#touch-event-like) · [Package guide](../packages/wechat.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/components/gesture.ts)

## isTransformInstance() {#is-transform-instance}

Narrow a native component selection before issuing transform commands.

- **Import** `@one-touch/wechat`

- **Type**

  ```ts
  function isTransformInstance(value: unknown): value is TransformInstance
  ```

- **Parameters**

  - `value` — Result of selectComponent.

- **Returns**

  Whether the selection exposes the transform component API.

- **Example**

  ```ts
  import { isTransformInstance } from '@one-touch/wechat'
  declare const host: { selectComponent(selector: string): unknown }
  const photo = host.selectComponent('#photo')
  if (isTransformInstance(photo)) photo.zoomTo(2)
  ```

- **See also**

  [TransformInstance](./wechat.md#transform-instance) · [Package guide](../packages/wechat.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/instances.ts)

## GestureInstance {#gesture-instance}

Native gesture behavior including synchronous replay.

- **Import** `@one-touch/wechat`

- **Type**

  ```ts
  type GestureInstance = Bound<
    ReturnType<typeof createGestureBehavior>['methods']
  >
  ```

- **Example**

  ```ts
  import type { GestureInstance } from '@one-touch/wechat'

  type Replay = GestureInstance['replay']
  ```

- **See also**

  [Package guide](../packages/wechat.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/instances.ts)

## TransformInstance {#transform-instance}

Motion commands and detached replay available on a transform component.

- **Import** `@one-touch/wechat`

- **Type**

  ```ts
  type TransformInstance = Bound<
    Omit<ReturnType<typeof createController>, 'syncMotion'>
      & ReturnType<typeof createReplay>
      & typeof profileMethods
  > & {
    refreshBounds(): void
  }
  ```

- **Example**

  ```ts
  import type { TransformInstance } from '@one-touch/wechat'

  function updateLayout(surface: TransformInstance) {
    surface.refreshBounds()
  }
  ```

- **See also**

  [Package guide](../packages/wechat.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/instances.ts)

## DraggableInstance {#draggable-instance}

Single-axis or free drag commands.

- **Import** `@one-touch/wechat`

- **Type**

  ```ts
  type DraggableInstance = Omit<
    TransformInstance,
    | 'zoomTo'
    | 'zoomBy'
    | 'rotateTo'
    | 'fitToView'
    | 'screenToContent'
    | 'contentToScreen'
  >
  ```

- **Example**

  ```ts
  import type { DraggableInstance } from '@one-touch/wechat'

  type DragState = ReturnType<DraggableInstance['getState']>
  ```

- **See also**

  [TransformInstance](./wechat.md#transform-instance) · [Package guide](../packages/wechat.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/instances.ts)

## ScrollCoordinatorInstance {#scroll-coordinator-instance}

Forward signed residual displacement once and return the unconsumed pixels.

- **Import** `@one-touch/wechat`

- **Type**

  ```ts
  type ScrollCoordinatorInstance = {
    refresh(): void
    consume(detail: HandoffDetail): number
    interrupt(): void
  }
  ```

- **Example**

  ```ts
  import type { ScrollCoordinatorInstance } from '@one-touch/wechat'

  type Consume = ScrollCoordinatorInstance['consume']
  ```

- **See also**

  [HandoffDetail](./wechat-motion.md#handoff-detail) · [Package guide](../packages/wechat.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/instances.ts)
