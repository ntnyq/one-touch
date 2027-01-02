---
outline: 2
pageClass: api-detail
---

# 元素与输入样本 {#overview}

## BindGestureOptions {#bind-gesture-options}

配置单个元素的输入策略。

- **导入** `one-touch/dom`、`@one-touch/dom`

- **类型**

  ```ts
  interface BindGestureOptions {
    touchAction?: string
    pointerTypes?: readonly string[]
    buttons?: number
    ignore?: string | ((event: unknown) => boolean)
    cancelOnLeave?: boolean
    preventClick?: boolean
    preventContextMenu?: boolean
    signal?: {
      readonly aborted: boolean
      addEventListener(type: 'abort', listener: () => void): void
      removeEventListener(type: 'abort', listener: () => void): void
    }
  }
  ```

- **详细信息**

  通过 `touchAction` 协调浏览器滚动，通过 `pointerTypes` 和 `buttons` 筛选输入源。

- **成员**

  - `touchAction` 设置 `touchAction: 'compute'` 后，DOM 绑定按已启用的识别器推导滚动和缩放策略。横向拖动可用 `only: ['pan']` 和 `pan: { axis: 'x' }` 保留纵向滚动和页面双指缩放。省略 `touchAction` 保留现有 CSS，显式 CSS 值优先。
  - `pointerTypes` 允许的指针类型。
  - `buttons` 允许的鼠标按钮。
  - `ignore` 按可见事件路径中的后代元素或判断函数过滤按下事件，支持开放式 Shadow DOM。被忽略触点的移动、抬起与取消不会影响其他触点。
  - `cancelOnLeave` 移出边界时取消手势。
  - `preventClick` 抑制手势后的点击。
  - `preventContextMenu` 阻止上下文菜单。
  - `signal` 用于取消绑定的信号。

- **示例**

  ```ts
  import type { BindGestureOptions } from 'one-touch/dom'

  const options: BindGestureOptions = { touchAction: 'pan-y' }
  ```

- **相关链接**

  [包文档](../packages/dom.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/dom/src/types.ts)

## GestureTarget {#gesture-target}

描述绑定所需的元素能力。

- **导入** `one-touch/dom`、`@one-touch/dom`

- **类型**

  ```ts
  interface GestureTarget {
    readonly style: {
      touchAction: string
    }
    addEventListener(
      type: string,
      listener: (event: unknown) => void,
      options?: {
        passive?: boolean
        capture?: boolean
      },
    ): void
    readonly ownerDocument?: {
      readonly defaultView: Pick<
        GestureTarget,
        'addEventListener' | 'removeEventListener'
      > | null
    }
    removeEventListener(
      type: string,
      listener: (event: unknown) => void,
      options?: {
        capture?: boolean
      },
    ): void
    setPointerCapture?(id: number): void
    releasePointerCapture?(id: number): void
  }
  ```

- **详细信息**

  适配器依赖监听器、样式及指针捕获等结构化接口。

- **成员**

  - `style` 读写元素的触摸策略。
  - `addEventListener` 注册事件监听器。
  - `ownerDocument` 通过元素所属文档及其窗口跟踪活动指针，在窗口失焦、页面离开或文档隐藏时取消会话。
  - `removeEventListener` 移除事件监听器。
  - `setPointerCapture` 捕获指定指针。
  - `releasePointerCapture` 释放已捕获的指针。

- **示例**

  ```ts
  import type { GestureTarget } from 'one-touch/dom'

  type AttachListener = GestureTarget['addEventListener']
  ```

- **相关链接**

  [包文档](../packages/dom.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/dom/src/types.ts)

## WheelOptions {#wheel-options}

配置滚轮和触控板的监听策略。

- **导入** `one-touch/dom`、`@one-touch/dom`

- **类型**

  ```ts
  interface WheelOptions {
    passive?: boolean
  }
  ```

- **详细信息**

  需要阻止浏览器默认操作时应显式关闭被动监听。

- **成员**

  - `passive` 是否使用被动监听。

- **示例**

  ```ts
  import type { WheelOptions } from 'one-touch/dom'

  const options: WheelOptions = { passive: false }
  ```

- **相关链接**

  [包文档](../packages/dom.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/dom/src/desktop.ts)

## TrackpadSample {#trackpad-sample}

描述一次滚轮事件对应的视口变化。

- **导入** `one-touch/dom`、`@one-touch/dom`

- **类型**

  ```ts
  interface TrackpadSample extends ClientPosition {
    readonly deltaX: number
    readonly deltaY: number
    readonly scale: number
  }
  ```

- **详细信息**

  使用 `deltaX` 和 `deltaY` 平移视口，使用 `scale` 应用增量缩放。

- **成员**

  - `deltaX` 水平位移。
  - `deltaY` 垂直位移。
  - `scale` 本次事件的缩放倍率。

- **示例**

  ```ts
  import type { TrackpadSample } from 'one-touch/dom'

  const scale = (sample: TrackpadSample) => sample.scale
  ```

- **相关链接**

  [包文档](../packages/dom.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/dom/src/desktop.ts)

## WheelSample {#wheel-sample}

保留滚轮事件的原始位移和单位。

- **导入** `one-touch/dom`、`@one-touch/dom`

- **类型**

  ```ts
  interface WheelSample extends ClientPosition {
    readonly deltaMode: number
    readonly deltaX: number
    readonly deltaY: number
    readonly ctrlKey: boolean
    readonly cancelable?: boolean
    preventDefault?(): void
  }
  ```

- **详细信息**

  读取 `deltaMode` 后再换算距离，取消默认行为前检查 `cancelable`。

- **成员**

  - `deltaMode` 滚动量的计量单位。
  - `deltaX` 水平滚动量。
  - `deltaY` 垂直滚动量。
  - `ctrlKey` 是否按下 Ctrl 键。
  - `cancelable` 当前事件是否允许取消。
  - `preventDefault` 阻止默认滚动行为。

- **示例**

  ```ts
  import type { WheelSample } from 'one-touch/dom'

  const delta = (sample: WheelSample) => [
    sample.deltaX,
    sample.deltaY,
    sample.deltaMode,
  ]
  ```

- **相关链接**

  [包文档](../packages/dom.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/dom/src/desktop.ts)

## HoverSample {#hover-sample}

描述指针进入或离开区域的样本。

- **导入** `one-touch/dom`、`@one-touch/dom`

- **类型**

  ```ts
  interface HoverSample extends ClientPosition {
    readonly type: string
    readonly pointerType?: string
  }
  ```

- **详细信息**

  通过 `pointerType` 区分设备，必要时使用鼠标事件作为回退。

- **成员**

  - `type` 进入或离开的事件类型。
  - `pointerType` 指针设备类型。

- **示例**

  ```ts
  import type { HoverSample } from 'one-touch/dom'

  const device = (sample: HoverSample) => sample.pointerType
  ```

- **相关链接**

  [包文档](../packages/dom.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/dom/src/desktop.ts)

## AutoScrollOptions {#auto-scroll-options}

设置浏览器边缘滚动的容器、父级、轴向和回调。

- **导入** `one-touch/dom`、`@one-touch/dom`

- **类型**

  ```ts
  interface AutoScrollOptions extends EdgeScrollOptions {
    container: Scroller
    parents?: readonly Scroller[]
    axis?: keyof Point
    onScroll?: (delta: Point) => void
  }
  ```

- **详细信息**

  距离以 CSS 像素表示。

- **成员**

  - `container` 当前滚动容器。
  - `parents` 参与剩余位移分配的祖先容器。
  - `axis` 可滚动的方向。
  - `onScroll` 滚动后的通知函数。

- **示例**

  ```ts
  import type { AutoScrollOptions } from 'one-touch/dom'

  const options: AutoScrollOptions = {
    container: document.documentElement,
    axis: 'y',
  }
  ```

- **相关链接**

  [EdgeScrollOptions](./edge-scroll.md#edge-scroll-options) · [Point](./math-geometry.md#point) · [包文档](../packages/dom.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/dom/src/autoScroll.ts)
