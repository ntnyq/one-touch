---
outline: 2
pageClass: api-detail
---

# 微信原生组件 {#overview}

## createGestureBehavior() {#create-gesture-behavior}

创建微信小程序原生 Behavior 配置。

- **导入** `@one-touch/wechat`

- **类型**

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

- **详细信息**

  通过 Behavior 注册后，将四个触摸阶段绑定到同一个交互区域。

- **示例**

  ```ts
  import { createGestureBehavior } from '@one-touch/wechat'
  const behavior = Behavior(createGestureBehavior())
  Component({ behaviors: [behavior] })
  ```

- **相关链接**

  [TouchEventLike](./core.md#touch-event-like) · [包文档](../packages/wechat.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/components/gesture.ts)

## isTransformInstance() {#is-transform-instance}

检查组件实例是否提供变换控制接口。

- **导入** `@one-touch/wechat`

- **类型**

  ```ts
  function isTransformInstance(value: unknown): value is TransformInstance
  ```

- **参数**

  - `value` selectComponent 返回的组件实例。

- **详细信息**

  对组件查询结果执行类型收窄后即可调用缩放、旋转和复位方法。

- **示例**

  ```ts
  import { isTransformInstance } from '@one-touch/wechat'
  declare const host: { selectComponent(selector: string): unknown }
  const photo = host.selectComponent('#photo')
  if (isTransformInstance(photo)) photo.zoomTo(2)
  ```

- **相关链接**

  [TransformInstance](./wechat.md#transform-instance) · [包文档](../packages/wechat.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/instances.ts)

## GestureInstance {#gesture-instance}

描述原生手势 Behavior 暴露的方法。

- **导入** `@one-touch/wechat`

- **类型**

  ```ts
  type GestureInstance = Bound<
    ReturnType<typeof createGestureBehavior>['methods']
  >
  ```

- **详细信息**

  通过组件实例控制手势并同步回放输入。

- **示例**

  ```ts
  import type { GestureInstance } from '@one-touch/wechat'

  type Replay = GestureInstance['replay']
  ```

- **相关链接**

  [包文档](../packages/wechat.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/instances.ts)

## TransformInstance {#transform-instance}

描述变换组件的控制接口。

- **导入** `@one-touch/wechat`

- **类型**

  ```ts
  type TransformInstance = Bound<
    Omit<ReturnType<typeof createController>, 'syncMotion'>
      & ReturnType<typeof createReplay>
      & typeof profileMethods
  > & {
    refreshBounds(): void
  }
  ```

- **详细信息**

  布局变化后刷新边界，再读取状态或执行动画、回放操作。

- **示例**

  ```ts
  import type { TransformInstance } from '@one-touch/wechat'

  function updateLayout(surface: TransformInstance) {
    surface.refreshBounds()
  }
  ```

- **相关链接**

  [包文档](../packages/wechat.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/instances.ts)

## DraggableInstance {#draggable-instance}

描述自由拖动或单轴拖动组件。

- **导入** `@one-touch/wechat`

- **类型**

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

- **详细信息**

  通过该接口控制平移和松手后的运动。

- **示例**

  ```ts
  import type { DraggableInstance } from '@one-touch/wechat'

  type DragState = ReturnType<DraggableInstance['getState']>
  ```

- **相关链接**

  [TransformInstance](./wechat.md#transform-instance) · [包文档](../packages/wechat.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/instances.ts)

## ScrollCoordinatorInstance {#scroll-coordinator-instance}

协调嵌套滚动区域。

- **导入** `@one-touch/wechat`

- **类型**

  ```ts
  type ScrollCoordinatorInstance = {
    refresh(): void
    consume(detail: HandoffDetail): number
    interrupt(): void
  }
  ```

- **详细信息**

  每次只转发一次带方向的剩余位移，消费结果以像素表示。

- **示例**

  ```ts
  import type { ScrollCoordinatorInstance } from '@one-touch/wechat'

  type Consume = ScrollCoordinatorInstance['consume']
  ```

- **相关链接**

  [HandoffDetail](./wechat-motion.md#handoff-detail) · [包文档](../packages/wechat.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/instances.ts)
