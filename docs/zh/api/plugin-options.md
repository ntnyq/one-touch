---
outline: 2
pageClass: api-detail
---

# 识别器选项 {#overview}

## BuiltinOptions {#builtin-options}

定义默认预设的识别阈值。

- **导入** `one-touch/plugin`、`@one-touch/plugin`

- **类型**

  ```ts
  interface BuiltinOptions {
    tap: {
      minDuration?: number
      maxDuration?: number
      tolerance?: number
    }
    doubleTap: {
      interval?: number
      distance?: number
    }
    longPress: {
      delay?: number
      tolerance?: number
    }
    pan: {
      threshold?: number | readonly [number, number]
      axisAngle?: number
      activationDelay?: number
      maxPointers?: number
      resumeAfterMultiTouch?: boolean
      filterTaps?: boolean
      velocityWindow?: number
      axis?: 'auto' | 'x' | 'y'
      axisThreshold?: number
      shouldLockAxis?: boolean
    }
    swipe: {
      velocityMode?: (typeof VELOCITY_MODE)[keyof typeof VELOCITY_MODE]
      distance?: number
      velocity?: number
      maxDuration?: number
      minDuration?: number
      axis?: 'auto' | 'x' | 'y'
      direction?: Exclude<
        (typeof DIRECTION)[keyof typeof DIRECTION],
        typeof DIRECTION.none
      >
      maxAngle?: number
    }
    pinch: {
      threshold?: number
      minScale?: number
      maxScale?: number
    }
    rotate: {
      threshold?: number
    }
    twoFingerPan: {
      threshold?: number
    }
    transform: {
      minPointers?: 1 | 2
      maxPointers?: 1 | 2
      shouldPreserveMotion?: boolean
    }
  }
  ```

- **详细信息**

  可按手势名称索引点击、拖动、滑动和双指变换的选项。

- **成员**

  - `tap` 点击时长与允许位移。
  - `doubleTap` 双击间隔与距离。
  - `longPress` 长按延迟与容差。
  - `pan` 拖动激活、轴向和速度采样。
  - `swipe` 滑动距离、时长和速度。
  - `pinch` 缩放阈值与范围。
  - `rotate` 旋转激活角度。
  - `twoFingerPan` 双指平移距离阈值。
  - `transform` 触点数量与连续变换策略。

- **示例**

  ```ts
  import type { BuiltinOptions } from 'one-touch/plugin'

  const options: BuiltinOptions['pan'] = { threshold: 6 }
  ```

- **相关链接**

  [VELOCITY_MODE](./plugin-options.md#velocity-mode) · [DIRECTION](./plugin-options.md#direction) · [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/options.ts)

## AdvancedOptions {#advanced-options}

描述按需注册的进阶识别器选项。

- **导入** `one-touch/plugin`、`@one-touch/plugin`

- **类型**

  ```ts
  interface AdvancedOptions {
    circle?: {
      minRadius?: number
      maxGap?: number
      maxDeviation?: number
    }
    pathGesture?: {
      template: readonly Point[]
      minLength?: number
      maxError?: number
    }
    longPressZoom?: BuiltinOptions['longPress'] & {
      distancePerDoubling?: number
    }
    multiFingerTransform?: {
      pointers?: number
      maxPressInterval?: number
    }
    flick?: Pick<BuiltinOptions['swipe'], 'velocity'>
    edgePan?: Pick<AdvancedOptions['edgeSwipe'], 'edge' | 'boundary' | 'inset'>
      & BuiltinOptions['twoFingerPan']
    panHold?: BuiltinOptions['longPress'] & BuiltinOptions['twoFingerPan']
    multiFingerMultiTap?: AdvancedOptions['multiTap']
      & NonNullable<AdvancedOptions['multiFingerTap']>
    forcePress?: {
      pressure?: number
    }
    multiTap: BuiltinOptions['tap']
      & BuiltinOptions['doubleTap'] & {
        count?: number
      }
    twoFingerTap: BuiltinOptions['tap'] & GroupTiming
    multiFingerLongPress?: BuiltinOptions['longPress']
      & Pick<
        AdvancedOptions['multiFingerSwipe'],
        'pointers' | 'maxPressInterval'
      >
    multiFingerTap?: BuiltinOptions['tap']
      & GroupTiming
      & Pick<
        AdvancedOptions['multiFingerSwipe'],
        'pointers' | 'maxPressInterval'
      >
    multiFingerPan?: BuiltinOptions['twoFingerPan']
      & Pick<
        AdvancedOptions['multiFingerSwipe'],
        'pointers' | 'maxPressInterval'
      >
    multiFingerSwipe: Pick<
      BuiltinOptions['swipe'],
      'distance' | 'velocity' | 'maxDuration'
    >
      & GroupTiming & {
        pointers?: number
      }
    edgeSwipe: Pick<
      BuiltinOptions['swipe'],
      'distance' | 'velocity' | 'maxDuration'
    > & {
      edge?: Edge
      boundary?: number
      inset?: number
    }
    pressRepeat: BuiltinOptions['longPress'] & {
      interval?: number
    }
    longPressPan: BuiltinOptions['longPress']
    doubleTapPan: BuiltinOptions['tap']
      & BuiltinOptions['doubleTap']
      & Pick<BuiltinOptions['pan'], 'threshold'>
  }
  ```

- **详细信息**

  按识别器名称取出相应配置，例如轨迹模板或多指数量。

- **成员**

  - `circle` 圆形轨迹。
  - `pathGesture` 有序折线模板。
  - `longPressZoom` 长按后缩放。
  - `multiFingerTransform` 多指复合变换。
  - `flick` 快速甩动。
  - `edgePan` 边缘拖动。
  - `panHold` 拖动后停留。
  - `multiFingerMultiTap` 多指连续点击。
  - `forcePress` 压力按压。
  - `multiTap` 连续点击。
  - `twoFingerTap` 双指点击。
  - `multiFingerLongPress` 多指长按。
  - `multiFingerTap` 多指平移。
  - `multiFingerPan` 多指点击。
  - `multiFingerSwipe` 多指滑动。
  - `edgeSwipe` 边缘滑动。
  - `pressRepeat` 持续按压重复触发。
  - `longPressPan` 长按后拖动。
  - `doubleTapPan` 第二次按下后拖动。

- **示例**

  ```ts
  import type { AdvancedOptions } from 'one-touch/plugin'

  const options: AdvancedOptions['multiTap'] = { count: 4 }
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [BuiltinOptions](./plugin-options.md#builtin-options) · [Edge](./plugin-options.md#edge) · [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/options.ts)

## Edge {#edge}

指定向内滑动的起始边缘。

- **导入** `one-touch/plugin`、`@one-touch/plugin`

- **类型**

  ```ts
  type Edge = (typeof EDGE)[keyof typeof EDGE]
  ```

- **详细信息**

  使用应用坐标系中的上、下、左、右四条边。

- **示例**

  ```ts
  import type { Edge } from 'one-touch/plugin'

  const startEdge: Edge = 'left'
  ```

- **相关链接**

  [EDGE](./plugin-options.md#edge-constant) · [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/options.ts)

## AXIS {#axis}

定义拖动轴向选项。

- **导入** `@one-touch/plugin`

- **类型**

  ```ts
  const AXIS: {
    readonly auto: 'auto'
    readonly x: 'x'
    readonly y: 'y'
  }
  ```

- **详细信息**

  可在自动判断、水平和垂直之间选择。

- **示例**

  ```ts
  import { AXIS } from '@one-touch/plugin'

  console.log(AXIS.x)
  ```

- **相关链接**

  [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/constants.ts)

## VELOCITY_MODE {#velocity-mode}

定义滑动判定使用的速度估计方式。

- **导入** `@one-touch/plugin`

- **类型**

  ```ts
  const VELOCITY_MODE: {
    readonly average: 'average'
    readonly release: 'release'
  }
  ```

- **详细信息**

  可使用全程平均速度或松手速度。

- **示例**

  ```ts
  import { VELOCITY_MODE } from '@one-touch/plugin'

  console.log(VELOCITY_MODE.release)
  ```

- **相关链接**

  [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/constants.ts)

## DIRECTION {#direction}

定义屏幕坐标中的移动方向。

- **导入** `@one-touch/plugin`

- **类型**

  ```ts
  const DIRECTION: {
    readonly none: 'none'
    readonly left: 'left'
    readonly right: 'right'
    readonly up: 'up'
    readonly down: 'down'
  }
  ```

- **详细信息**

  除上下左右外，还包含没有方向的状态。

- **示例**

  ```ts
  import { DIRECTION } from '@one-touch/plugin'

  console.log(DIRECTION.right)
  ```

- **相关链接**

  [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/constants.ts)

## EDGE {#edge-constant}

定义应用坐标系的四条边界。

- **导入** `@one-touch/plugin`

- **类型**

  ```ts
  const EDGE: {
    readonly left: 'left'
    readonly right: 'right'
    readonly top: 'top'
    readonly bottom: 'bottom'
  }
  ```

- **详细信息**

  用于指定边缘拖动和边缘滑动的起始侧。

- **示例**

  ```ts
  import { EDGE } from '@one-touch/plugin'

  console.log(EDGE.left)
  ```

- **相关链接**

  [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/constants.ts)

## POINTER_COUNT {#pointer-count}

定义内置变换识别器支持的单指和双指数量。

- **导入** `@one-touch/plugin`

- **类型**

  ```ts
  const POINTER_COUNT: {
    readonly single: 1
    readonly pair: 2
  }
  ```

- **详细信息**

  用于设置允许参与变换的触点范围。

- **示例**

  ```ts
  import { POINTER_COUNT } from '@one-touch/plugin'

  console.log(POINTER_COUNT.pair)
  ```

- **相关链接**

  [包文档](../packages/plugin.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/constants.ts)
