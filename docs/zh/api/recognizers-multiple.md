---
outline: 2
pageClass: api-detail
---

# 多指手势 {#overview}

## createMultiTouch() {#create-multi-touch}

监听活动触点数跨越双指阈值的变化。

- **导入** `one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  function createMultiTouch(): ReturnType<
    typeof import('one-touch/recognizers').createMultiTouch
  >
  ```

- **返回值**

  返回 `multiTouch` 识别器插件，可传给 [createManager()](./manager.md#create-manager)。

- **事件**

  `multiTouchStart`, `multiTouchEnd`

- **详细信息**

  即使触点静止，第二指按下或触点数降到两个以下也会产生相应事件。

- **示例**

  ```ts
  import { createManager } from 'one-touch/manager'
  import { createMultiTouch } from 'one-touch/recognizers'
  createManager({
    plugins: [createMultiTouch()],
    onMultiTouchStart: console.log,
  })
  ```

- **相关链接**

  [包文档](../packages/recognizers.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/multiTouch.ts)

## createMultiFingerTap() {#create-multi-finger-tap}

识别指定数量手指同时完成的点击。

- **导入** `one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  function createMultiFingerTap(
    options?: AdvancedOptions['multiFingerTap'],
  ): ReturnType<typeof import('one-touch/recognizers').createMultiFingerTap>
  ```

- **参数**

  | 选项                 | 默认值     | 说明                                     |
  | -------------------- | ---------- | ---------------------------------------- |
  | `maxPressInterval`   | `Infinity` | 首个和最后一个触点按下的最大间隔（毫秒） |
  | `maxReleaseInterval` | `Infinity` | 首个和最后一个触点抬起的最大间隔（毫秒） |
  | `minDuration`        | `0`        | 最短按压时间（毫秒）                     |
  | `maxDuration`        | `250`      | 最长按压时间（毫秒）                     |
  | `tolerance`          | `10`       | 允许偏离起点的距离                       |
  | `pointers`           | `2`        | 必须同时按下的触点数                     |

- **返回值**

  返回 `multiFingerTap` 识别器插件，可传给 [createManager()](./manager.md#create-manager)。

- **事件**

  `multiFingerTap`

- **详细信息**

  所有触点必须存在重叠的按压时间，并满足按下和抬起间隔要求。

- **示例**

  ```ts
  import { createMultiFingerTap } from 'one-touch/recognizers'
  const plugin = createMultiFingerTap({ pointers: 3 })
  ```

- **相关链接**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [包文档](../packages/recognizers.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/multiple.ts)

## createMultiFingerMultiTap() {#create-multi-finger-multi-tap}

识别连续多次的多指点击。

- **导入** `one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  function createMultiFingerMultiTap(
    options?: AdvancedOptions['multiFingerMultiTap'],
  ): ReturnType<
    typeof import('one-touch/recognizers').createMultiFingerMultiTap
  >
  ```

- **参数**

  | 选项                 | 默认值     | 说明                                     |
  | -------------------- | ---------- | ---------------------------------------- |
  | `minDuration`        | `0`        | 最短按压时间（毫秒）                     |
  | `maxDuration`        | `250`      | 最长按压时间（毫秒）                     |
  | `tolerance`          | `10`       | 允许偏离起点的距离                       |
  | `interval`           | `300`      | 相邻两次点击的最大间隔（毫秒）           |
  | `distance`           | `24`       | 相邻点击的最大距离                       |
  | `count`              | `2`        | 连续点击次数                             |
  | `pointers`           | `2`        | 必须同时按下的触点数                     |
  | `maxPressInterval`   | `Infinity` | 首个和最后一个触点按下的最大间隔（毫秒） |
  | `maxReleaseInterval` | `Infinity` | 首个和最后一个触点抬起的最大间隔（毫秒） |

- **返回值**

  返回 `multiFingerMultiTap` 识别器插件，可传给 [createManager()](./manager.md#create-manager)。

- **事件**

  `multiFingerMultiTap`

- **详细信息**

  使用每轮全部参与触点的最终中心比较相邻两次点击的位置。

- **示例**

  ```ts
  import { createMultiFingerMultiTap } from 'one-touch/recognizers'
  const doubleTap = createMultiFingerMultiTap({ pointers: 2, count: 2 })
  ```

- **相关链接**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [包文档](../packages/recognizers.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/press/groupTaps.ts)

## createMultiFingerLongPress() {#create-multi-finger-long-press}

识别指定数量触点的静止长按。

- **导入** `one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  function createMultiFingerLongPress(
    options?: AdvancedOptions['multiFingerLongPress'],
  ): ReturnType<
    typeof import('one-touch/recognizers').createMultiFingerLongPress
  >
  ```

- **参数**

  | 选项               | 默认值     | 说明                                     |
  | ------------------ | ---------- | ---------------------------------------- |
  | `maxPressInterval` | `Infinity` | 首个和最后一个触点按下的最大间隔（毫秒） |
  | `delay`            | `500`      | 激活前的等待时间（毫秒）                 |
  | `tolerance`        | `10`       | 允许偏离起点的距离                       |
  | `pointers`         | `2`        | 必须同时按下的触点数                     |

- **返回值**

  返回 `multiFingerLongPress` 识别器插件，可传给 [createManager()](./manager.md#create-manager)。

- **事件**

  `multiFingerLongPress`

- **详细信息**

  从触点到齐时开始计时，满足时长后触发一次。

- **示例**

  ```ts
  import { createMultiFingerLongPress } from 'one-touch/recognizers'
  const hold = createMultiFingerLongPress({ pointers: 3, delay: 600 })
  ```

- **相关链接**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [包文档](../packages/recognizers.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/multiple.ts)

## createMultiFingerPan() {#create-multi-finger-pan}

跟踪指定数量触点的中心移动。

- **导入** `one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  function createMultiFingerPan(
    options?: AdvancedOptions['multiFingerPan'],
  ): ReturnType<typeof import('one-touch/recognizers').createMultiFingerPan>
  ```

- **参数**

  | 选项               | 默认值     | 说明                                     |
  | ------------------ | ---------- | ---------------------------------------- |
  | `maxPressInterval` | `Infinity` | 首个和最后一个触点按下的最大间隔（毫秒） |
  | `threshold`        | `8`        | 最小激活距离                             |
  | `pointers`         | `2`        | 必须同时按下的触点数                     |

- **返回值**

  返回 `multiFingerPan` 识别器插件，可传给 [createManager()](./manager.md#create-manager)。

- **事件**

  `multiFingerPanStart`, `multiFingerPan`, `multiFingerPanEnd`, `multiFingerPanCancel`

- **详细信息**

  以所有触点到齐时的中心作为拖动起点。

- **示例**

  ```ts
  import { createMultiFingerPan } from 'one-touch/recognizers'
  const plugin = createMultiFingerPan({ pointers: 3, threshold: 4 })
  ```

- **相关链接**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [包文档](../packages/recognizers.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/multiple.ts)

## createMultiFingerSwipe() {#create-multi-finger-swipe}

识别多个触点共同滑动的手势。

- **导入** `one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  function createMultiFingerSwipe(
    options?: AdvancedOptions['multiFingerSwipe'],
  ): ReturnType<typeof import('one-touch/recognizers').createMultiFingerSwipe>
  ```

- **参数**

  | 选项                 | 默认值     | 说明                                     |
  | -------------------- | ---------- | ---------------------------------------- |
  | `maxPressInterval`   | `Infinity` | 首个和最后一个触点按下的最大间隔（毫秒） |
  | `maxReleaseInterval` | `Infinity` | 首个和最后一个触点抬起的最大间隔（毫秒） |
  | `distance`           | `30`       | 最小滑动距离                             |
  | `velocity`           | `0.3`      | 最低速度（输入单位每毫秒）               |
  | `maxDuration`        | `500`      | 最长按压时间（毫秒）                     |
  | `pointers`           | `2`        | 必须同时按下的触点数                     |

- **返回值**

  返回 `multiFingerSwipe` 识别器插件，可传给 [createManager()](./manager.md#create-manager)。

- **事件**

  `multiFingerSwipe`

- **详细信息**

  每个触点都需要沿整体移动方向滑动。

- **示例**

  ```ts
  import { createMultiFingerSwipe } from 'one-touch/recognizers'
  const plugin = createMultiFingerSwipe({ pointers: 3 })
  ```

- **相关链接**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [包文档](../packages/recognizers.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/multiple.ts)

## createMultiFingerTransform() {#create-multi-finger-transform}

根据所有参与触点拟合平移、旋转和等比缩放。

- **导入** `one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  function createMultiFingerTransform(
    options?: AdvancedOptions['multiFingerTransform'],
  ): ReturnType<
    typeof import('one-touch/recognizers').createMultiFingerTransform
  >
  ```

- **参数**

  | 选项               | 默认值     | 说明                                     |
  | ------------------ | ---------- | ---------------------------------------- |
  | `pointers`         | `3`        | 必须同时按下的触点数                     |
  | `maxPressInterval` | `Infinity` | 首个和最后一个触点按下的最大间隔（毫秒） |

- **返回值**

  返回 `multiFingerTransform` 识别器插件，可传给 [createManager()](./manager.md#create-manager)。

- **事件**

  `multiFingerTransformStart`, `multiFingerTransform`, `multiFingerTransformEnd`, `multiFingerTransformCancel`

- **详细信息**

  任意一个参与触点抬起时结束本轮变换。

- **示例**

  ```ts
  import { createMultiFingerTransform } from 'one-touch/recognizers'
  const transform = createMultiFingerTransform({ pointers: 4 })
  ```

- **相关链接**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [包文档](../packages/recognizers.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/transform/groupTransform.ts)
