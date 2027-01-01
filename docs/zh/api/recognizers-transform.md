---
outline: 2
pageClass: api-detail
---

# 双指手势与复合变换 {#overview}

## createPinch() {#create-pinch}

识别双指间距变化。

- **导入** `one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  function createPinch(
    options?: BuiltinOptions['pinch'],
  ): ReturnType<typeof import('one-touch/recognizers').createPinch>
  ```

- **参数**

  | 选项        | 默认值     | 说明                     |
  | ----------- | ---------- | ------------------------ |
  | `minScale`  | `0`        | 允许的最小倍率           |
  | `maxScale`  | `Infinity` | 允许的最大倍率           |
  | `threshold` | `0.02`     | 相对初始倍率的最小变化量 |

- **返回值**

  返回 `pinch` 识别器插件，可传给 [createManager()](./manager.md#create-manager)。

- **事件**

  `pinchStart`, `pinch`, `pinchEnd`, `pinchCancel`

- **详细信息**

  以初始间距为基准计算缩放倍率，通过阈值控制激活时机。

- **示例**

  ```ts
  import { createPinch } from 'one-touch/recognizers'
  const plugin = createPinch()
  ```

- **相关链接**

  [BuiltinOptions](./plugin-options.md#builtin-options) · [包文档](../packages/recognizers.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/transform/pinch.ts)

## createRotate() {#create-rotate}

识别双指连线的旋转。

- **导入** `one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  function createRotate(
    options?: BuiltinOptions['rotate'],
  ): ReturnType<typeof import('one-touch/recognizers').createRotate>
  ```

- **参数**

  | 选项        | 默认值 | 说明               |
  | ----------- | ------ | ------------------ |
  | `threshold` | `3`    | 最小旋转角度（度） |

- **返回值**

  返回 `rotate` 识别器插件，可传给 [createManager()](./manager.md#create-manager)。

- **事件**

  `rotateStart`, `rotate`, `rotateEnd`, `rotateCancel`

- **详细信息**

  以度为单位设置激活阈值，顺时针为正方向。

- **示例**

  ```ts
  import { createRotate } from 'one-touch/recognizers'
  const plugin = createRotate()
  ```

- **相关链接**

  [BuiltinOptions](./plugin-options.md#builtin-options) · [包文档](../packages/recognizers.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/transform/rotate.ts)

## createTransform() {#create-transform}

将平移、缩放和旋转合并为连续的变换事件。

- **导入** `one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  function createTransform(
    options?: BuiltinOptions['transform'],
  ): ReturnType<typeof import('one-touch/recognizers').createTransform>
  ```

- **参数**

  | 选项                   | 默认值 | 说明                       |
  | ---------------------- | ------ | -------------------------- |
  | `minPointers`          | `1`    | 所需的最少触点数           |
  | `maxPointers`          | `2`    | 允许的最大触点数           |
  | `shouldPreserveMotion` | `true` | 触点变化时是否保留累计运动 |

- **返回值**

  返回 `transform` 识别器插件，可传给 [createManager()](./manager.md#create-manager)。

- **事件**

  `transformStart`, `transform`, `transformEnd`, `transformCancel`

- **详细信息**

  允许在触点数量变化时保留已累计的运动。

- **示例**

  ```ts
  import { createTransform } from 'one-touch/recognizers'
  const plugin = createTransform()
  ```

- **相关链接**

  [BuiltinOptions](./plugin-options.md#builtin-options) · [包文档](../packages/recognizers.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/transform/transform.ts)

## createTwoFingerPan() {#create-two-finger-pan}

识别固定双指组合的平移。

- **导入** `one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  function createTwoFingerPan(
    options?: BuiltinOptions['twoFingerPan'],
  ): ReturnType<typeof import('one-touch/recognizers').createTwoFingerPan>
  ```

- **参数**

  | 选项        | 默认值 | 说明         |
  | ----------- | ------ | ------------ |
  | `threshold` | `8`    | 最小激活距离 |

- **返回值**

  返回 `twoFingerPan` 识别器插件，可传给 [createManager()](./manager.md#create-manager)。

- **事件**

  `twoFingerPanStart`, `twoFingerPan`, `twoFingerPanEnd`, `twoFingerPanCancel`

- **详细信息**

  跟踪两点中心位移，达到距离阈值后激活。

- **示例**

  ```ts
  import { createTwoFingerPan } from 'one-touch/recognizers'
  const plugin = createTwoFingerPan()
  ```

- **相关链接**

  [BuiltinOptions](./plugin-options.md#builtin-options) · [包文档](../packages/recognizers.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/movement/twoFingerPan.ts)

## createTwoFingerTap() {#create-two-finger-tap}

识别两个触点同时在屏幕上短暂停留的点击。

- **导入** `one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  function createTwoFingerTap(
    options?: AdvancedOptions['twoFingerTap'],
  ): ReturnType<typeof import('one-touch/recognizers').createTwoFingerTap>
  ```

- **参数**

  | 选项                 | 默认值     | 说明                                     |
  | -------------------- | ---------- | ---------------------------------------- |
  | `maxPressInterval`   | `Infinity` | 首个和最后一个触点按下的最大间隔（毫秒） |
  | `maxReleaseInterval` | `Infinity` | 首个和最后一个触点抬起的最大间隔（毫秒） |
  | `minDuration`        | `0`        | 最短按压时间（毫秒）                     |
  | `maxDuration`        | `250`      | 最长按压时间（毫秒）                     |
  | `tolerance`          | `10`       | 允许偏离起点的距离                       |

- **返回值**

  返回 `twoFingerTap` 识别器插件，可传给 [createManager()](./manager.md#create-manager)。

- **事件**

  `twoFingerTap`

- **详细信息**

  两个触点均需保持在各自起点的容差范围内。

- **示例**

  ```ts
  import { createTwoFingerTap } from 'one-touch/recognizers'
  const plugin = createTwoFingerTap({ tolerance: 6 })
  ```

- **相关链接**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [包文档](../packages/recognizers.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/multiple.ts)
