---
outline: 2
pageClass: api-detail
---

# 小程序与小游戏 {#overview}

## createTouchHandlers() {#create-touch-handlers}

将原生或框架触摸事件转发给组件会话。

- **导入** `one-touch/miniprogram`、`@one-touch/miniprogram`

- **类型**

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

- **参数**

  - `gesture` 由组件持有并负责销毁的会话。

- **返回值**

  返回稳定的事件处理函数，可用于 JSX 属性或逐项绑定到小程序模板。

- **示例**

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

- **相关链接**

  [TouchEventLike](./core.md#touch-event-like) · [GestureFrame](./core.md#gesture-frame) · [包文档](../packages/miniprogram.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/miniprogram/src/core.ts)

## bindMiniGame() {#bind-mini-game}

将小游戏全局输入接入独立会话。

- **导入** `one-touch/miniprogram`、`@one-touch/miniprogram`

- **类型**

  ```ts
  function bindMiniGame<TRaw>(
    target: MiniGameTarget<TRaw>,
    gesture: GestureInstance<TRaw>,
  ): () => void
  ```

- **参数**

  - `target` 提供触摸监听注册与移除方法的宿主。
  - `gesture` 由调用方管理的会话。

- **返回值**

  返回的清理函数会取消会话并移除对应监听器，可重复调用。

- **示例**

  ```ts
  import { createGesture } from 'one-touch'
  import { bindMiniGame, type MiniGameTarget } from 'one-touch/miniprogram'
  declare const wx: MiniGameTarget
  const gesture = createGesture()
  const unbind = bindMiniGame(wx, gesture)
  unbind()
  gesture.destroy()
  ```

- **相关链接**

  [MiniGameTarget](./miniprogram.md#mini-game-target) · [包文档](../packages/miniprogram.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/miniprogram/src/game.ts)

## MiniGameTarget {#mini-game-target}

定义小游戏全局触摸订阅接口。

- **导入** `one-touch/miniprogram`、`@one-touch/miniprogram`

- **类型**

  ```ts
  type MiniGameTarget<TRaw = unknown> = {
    [K in `${'on' | 'off'}Touch${Capitalize<InputType>}`]: (
      listener: (event: TouchEventLike & TRaw) => void,
    ) => void
  }
  ```

- **详细信息**

  四个输入阶段各自提供注册函数和按监听器移除的函数。

- **示例**

  ```ts
  import type { MiniGameTarget } from 'one-touch/miniprogram'

  type StartListener = Parameters<MiniGameTarget['onTouchStart']>[0]
  ```

- **相关链接**

  [InputType](./core.md#input-type-union) · [TouchEventLike](./core.md#touch-event-like) · [包文档](../packages/miniprogram.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/miniprogram/src/game.ts)
