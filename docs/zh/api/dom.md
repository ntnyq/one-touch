---
outline: 2
pageClass: api-detail
---

# 浏览器输入 {#overview}

## bindGesture() {#bind-gesture}

将手势会话绑定到浏览器元素。

- **导入** `one-touch/dom`、`@one-touch/dom`

- **类型**

  ```ts
  function bindGesture(
    target: GestureTarget,
    gesture: GestureInstance,
    options?: BindGestureOptions,
  ): () => void
  ```

- **参数**

  - `target` 接收指针或触摸事件的元素。
  - `gesture` 解绑时重置的会话。
  - `options` 浏览器滚动、过滤与取消策略。

- **详细信息**

  优先使用指针事件，缺少支持时使用触摸事件。返回的解绑函数可重复调用，卸载时还需销毁会话。

  触控笔按下后，若移动事件的 `buttons` 从非零变为零，或 `pointerout` 上报 `buttons: 0` 且没有 `relatedTarget`，绑定器按 `pointerCancel` 策略取消输入。跨元素移动或移动时始终上报零按键不会触发这项判断。

- **示例**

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

- **相关链接**

  [GestureTarget](./dom-types.md#gesture-target) · [BindGestureOptions](./dom-types.md#bind-gesture-options) · [包文档](../packages/dom.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/dom/src/core.ts)

## bindWheel() {#bind-wheel}

监听滚轮增量。

- **导入** `one-touch/dom`、`@one-touch/dom`

- **类型**

  ```ts
  function bindWheel(
    target: GestureTarget,
    listener: (event: WheelSample) => void,
    options?: WheelOptions,
  ): () => void
  ```

- **参数**

  - `target` 接收滚轮事件的元素。
  - `listener` 接收原始单位滚动增量的回调。
  - `options` 被动监听策略。

- **详细信息**

  默认使用被动监听，保留平台原始单位。返回移除监听器的函数。

- **示例**

  ```ts
  import { bindWheel } from 'one-touch/dom'
  const stop = bindWheel(document.body, event => console.log(event.deltaY))
  stop()
  ```

- **相关链接**

  [GestureTarget](./dom-types.md#gesture-target) · [WheelSample](./dom-types.md#wheel-sample) · [WheelOptions](./dom-types.md#wheel-options) · [包文档](../packages/dom.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/dom/src/desktop.ts)

## bindTrackpad() {#bind-trackpad}

将滚轮事件解释为滚动或缩放。

- **导入** `one-touch/dom`、`@one-touch/dom`

- **类型**

  ```ts
  function bindTrackpad(
    target: GestureTarget,
    listener: (sample: TrackpadSample, event: WheelSample) => void,
    options?: WheelOptions,
  ): () => void
  ```

- **参数**

  - `target` 视口元素。
  - `listener` 接收规范化运动和原始事件的回调。
  - `options` 底层滚轮监听策略。

- **详细信息**

  按住 Ctrl 滚动时产生缩放样本，返回值可单独解除该监听。

- **示例**

  ```ts
  import { bindTrackpad } from 'one-touch/dom'
  const stop = bindTrackpad(document.body, sample => console.log(sample.scale))
  stop()
  ```

- **相关链接**

  [GestureTarget](./dom-types.md#gesture-target) · [TrackpadSample](./dom-types.md#trackpad-sample) · [WheelSample](./dom-types.md#wheel-sample) · [WheelOptions](./dom-types.md#wheel-options) · [包文档](../packages/dom.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/dom/src/desktop.ts)

## bindHover() {#bind-hover}

跟踪鼠标或笔的悬停状态。

- **导入** `one-touch/dom`、`@one-touch/dom`

- **类型**

  ```ts
  function bindHover(
    target: GestureTarget,
    listener: (isInside: boolean, event: HoverSample) => void,
  ): () => void
  ```

- **参数**

  - `target` 需要观察的元素。
  - `listener` 接收进入、离开状态和视口坐标的回调。

- **详细信息**

  悬停与触摸会话独立，释放时调用返回的清理函数。

- **示例**

  ```ts
  import { bindHover } from 'one-touch/dom'
  const stop = bindHover(document.body, isInside => console.log(isInside))
  stop()
  ```

- **相关链接**

  [GestureTarget](./dom-types.md#gesture-target) · [HoverSample](./dom-types.md#hover-sample) · [包文档](../packages/dom.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/dom/src/desktop.ts)

## bindKeyboard() {#bind-keyboard}

为可聚焦控件绑定无修饰键的键盘操作。

- **导入** `one-touch/dom`、`@one-touch/dom`

- **类型**

  ```ts
  function bindKeyboard(
    target: GestureTarget,
    handle: (key: string, repeat: boolean) => boolean,
  ): () => void
  ```

- **参数**

  - `target` 有可访问名称且可聚焦的控件。
  - `handle` 返回 true 时消费按键并阻止默认行为。

- **详细信息**

  保留 Tab 导航、文本编辑和输入法组合行为，返回可重复调用的解绑函数。

- **示例**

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

- **相关链接**

  [GestureTarget](./dom-types.md#gesture-target) · [包文档](../packages/dom.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/dom/src/keyboard.ts)

## consumeScroll() {#consume-scroll}

沿手指移动的主轴滚动从左向右布局的容器。

- **导入** `one-touch/dom`、`@one-touch/dom`

- **类型**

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

- **参数**

  - `element` 支持同步滚动的元素。
  - `delta` 以 CSS 像素计的手指位移。
  - `axis` 允许滚动的方向。

- **返回值**

  返回已消费的有符号手指位移，可用于嵌套手势交接。

- **示例**

  ```ts
  import { consumeScroll } from 'one-touch/dom'
  consumeScroll(document.documentElement, { x: 0, y: -20 }, 'y')
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [包文档](../packages/dom.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/dom/src/scroll.ts)

## createAutoScroll() {#create-auto-scroll}

根据最近的客户端坐标持续驱动浏览器边缘滚动。

- **导入** `one-touch/dom`、`@one-touch/dom`

- **类型**

  ```ts
  function createAutoScroll(options: AutoScrollOptions): {
    update: (client: Point) => void
    stop: () => void
    destroy: () => void
  }
  ```

- **参数**

  - `options` 容器、父级、速度和滚动通知。

- **详细信息**

  拖动时更新位置，抬起或取消时停止，卸载时销毁。手指静止在边缘时仍会滚动。

- **示例**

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

- **相关链接**

  [AutoScrollOptions](./dom-types.md#auto-scroll-options) · [Point](./math-geometry.md#point) · [包文档](../packages/dom.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/dom/src/autoScroll.ts)
