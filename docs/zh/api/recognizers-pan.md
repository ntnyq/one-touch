---
outline: 2
pageClass: api-detail
---

# 拖动与滑动 {#overview}

## createPan() {#create-pan}

跟踪单指拖动的开始、移动、结束和取消。

- **导入** `one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  function createPan(
    options?: BuiltinOptions['pan'],
  ): ReturnType<typeof import('one-touch/recognizers').createPan>
  ```

- **参数**

  | 选项                    | 默认值  | 说明                                 |
  | ----------------------- | ------- | ------------------------------------ |
  | `axisAngle`             | `45`    | 初始移动与主轴的最大夹角（度）       |
  | `activationDelay`       | `0`     | 开始跟踪后允许激活的最早时间（毫秒） |
  | `maxPointers`           | `1`     | 允许的最大触点数                     |
  | `resumeAfterMultiTouch` | `false` | 多指操作后允许剩余一指重新激活拖动   |
  | `filterTaps`            | `false` | 激活前是否要求移出点击容差范围       |
  | `velocityWindow`        | `60`    | 松手速度平滑窗口（毫秒），零表示关闭 |
  | `axis`                  | `auto`  | 初始轴向限制                         |
  | `axisThreshold`         | `0`     | 判断方向的位移，零表示沿用激活距离   |
  | `shouldLockAxis`        | `false` | 是否锁定首次判定的主轴               |
  | `threshold`             | `8`     | 最小激活距离                         |

  `resumeAfterMultiTouch` 默认为 `false`。开启后，触点从多个减少到一个时，若原拖动已中断，剩余手指从当前位置重新计算位移、速度、方向和激活延迟。下一次满足阈值的移动依次触发 `panStart` 和 `pan`。若 `maxPointers` 允许原主指继续拖动，则沿用原起点。正常抬指只需开启拖动选项。若手指被系统取消，还需在管理器上设置 `pointerCancel: 'contact'`。单指拖动使用分段时长，`onInput` 仍使用完整会话时长。切换时不会合成按下事件，也不会重新启动点击、长按或滑动识别。已有竞争规则仍然有效。

- **返回值**

  返回 `pan` 识别器插件，可传给 [createManager()](./manager.md#create-manager)。

- **事件**

  `panStart`, `pan`, `panEnd`, `panCancel`

- **详细信息**

  可配置激活距离、方向限制和速度采样窗口。

- **示例**

  ```ts
  import { createPan } from 'one-touch/recognizers'
  const drag = createPan({ threshold: 4, axis: 'x', shouldLockAxis: true })
  ```

- **相关链接**

  [BuiltinOptions](./plugin-options.md#builtin-options) · [包文档](../packages/recognizers.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/movement/pan.ts)

## createSwipe() {#create-swipe}

在抬起时判断是否满足滑动条件。

- **导入** `one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  function createSwipe(
    options?: BuiltinOptions['swipe'],
  ): ReturnType<typeof import('one-touch/recognizers').createSwipe>
  ```

- **参数**

  | 选项           | 默认值    | 说明                       |
  | -------------- | --------- | -------------------------- |
  | `velocityMode` | `average` | 使用平均速度或松手速度判定 |
  | `minDuration`  | `0`       | 最短按压时间（毫秒）       |
  | `axis`         | `auto`    | 初始轴向限制               |
  | `maxAngle`     | `45`      | 与主轴的最大夹角（度）     |
  | `distance`     | `30`      | 最小滑动距离               |
  | `velocity`     | `0.3`     | 最低速度（输入单位每毫秒） |
  | `maxDuration`  | `500`     | 最长按压时间（毫秒）       |
  | `direction`    | `不限`    | 允许的滑动方向             |

- **返回值**

  返回 `swipe` 识别器插件，可传给 [createManager()](./manager.md#create-manager)。

- **事件**

  `swipe`

- **详细信息**

  根据位移、时长和速度判定，速度可选平均速度或松手速度。

- **示例**

  ```ts
  import { createSwipe } from 'one-touch/recognizers'
  const flick = createSwipe({ distance: 40 })
  ```

- **相关链接**

  [BuiltinOptions](./plugin-options.md#builtin-options) · [包文档](../packages/recognizers.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/movement/swipe.ts)

## createFlick() {#create-flick}

根据滤波后的松手速度识别快速甩动。

- **导入** `one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  function createFlick(
    options?: AdvancedOptions['flick'],
  ): ReturnType<typeof import('one-touch/recognizers').createFlick>
  ```

- **参数**

  | 选项       | 默认值 | 说明                       |
  | ---------- | ------ | -------------------------- |
  | `velocity` | `0.5`  | 最低速度（输入单位每毫秒） |

- **返回值**

  返回 `flick` 识别器插件，可传给 [createManager()](./manager.md#create-manager)。

- **事件**

  `flick`

- **详细信息**

  适用于移动距离较短但松手速度较高的操作。

- **示例**

  ```ts
  import { createFlick } from 'one-touch/recognizers'
  const flick = createFlick({ velocity: 0.6 })
  ```

- **相关链接**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [包文档](../packages/recognizers.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/activation.ts)

## createPanHold() {#create-pan-hold}

识别拖动后的静止停留。

- **导入** `one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  function createPanHold(
    options?: AdvancedOptions['panHold'],
  ): ReturnType<typeof import('one-touch/recognizers').createPanHold>
  ```

- **参数**

  | 选项        | 默认值 | 说明                     |
  | ----------- | ------ | ------------------------ |
  | `threshold` | `8`    | 最小激活距离             |
  | `tolerance` | `4`    | 停留期间的允许移动半径   |
  | `delay`     | `500`  | 激活前的等待时间（毫秒） |

- **返回值**

  返回 `panHold` 识别器插件，可传给 [createManager()](./manager.md#create-manager)。

- **事件**

  `panHold`

- **详细信息**

  拖动激活后，触点在容差半径内停留足够时长时触发一次。

- **示例**

  ```ts
  import { createPanHold } from 'one-touch/recognizers'
  const hold = createPanHold({ delay: 400 })
  ```

- **相关链接**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [包文档](../packages/recognizers.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/activation.ts)

## createEdgePan() {#create-edge-pan}

识别从边缘区域向内开始的拖动。

- **导入** `one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  function createEdgePan(
    options?: AdvancedOptions['edgePan'],
  ): ReturnType<typeof import('one-touch/recognizers').createEdgePan>
  ```

- **参数**

  | 选项        | 默认值 | 说明                   |
  | ----------- | ------ | ---------------------- |
  | `edge`      | `left` | 起始边缘               |
  | `boundary`  | `0`    | 边缘所在的坐标         |
  | `inset`     | `24`   | 允许激活的边缘区域宽度 |
  | `threshold` | `8`    | 最小激活距离           |

- **返回值**

  返回 `edgePan` 识别器插件，可传给 [createManager()](./manager.md#create-manager)。

- **事件**

  `edgePanStart`, `edgePan`, `edgePanEnd`, `edgePanCancel`

- **详细信息**

  按下位置必须位于指定边界带内，激活后持续跟踪到抬起。

- **示例**

  ```ts
  import { createEdgePan } from 'one-touch/recognizers'
  const pan = createEdgePan({ edge: 'bottom', boundary: 640 })
  ```

- **相关链接**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [包文档](../packages/recognizers.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/movement/edgeSwipe.ts)

## createEdgeSwipe() {#create-edge-swipe}

识别从指定边缘向内的快速滑动。

- **导入** `one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  function createEdgeSwipe(
    options?: AdvancedOptions['edgeSwipe'],
  ): ReturnType<typeof import('one-touch/recognizers').createEdgeSwipe>
  ```

- **参数**

  | 选项          | 默认值 | 说明                       |
  | ------------- | ------ | -------------------------- |
  | `distance`    | `30`   | 最小滑动距离               |
  | `velocity`    | `0.3`  | 最低速度（输入单位每毫秒） |
  | `maxDuration` | `500`  | 最长按压时间（毫秒）       |
  | `edge`        | `left` | 起始边缘                   |
  | `boundary`    | `0`    | 边缘所在的坐标             |
  | `inset`       | `24`   | 允许激活的边缘区域宽度     |

- **返回值**

  返回 `edgeSwipe` 识别器插件，可传给 [createManager()](./manager.md#create-manager)。

- **事件**

  `edgeSwipe`

- **详细信息**

  按下位置、移动距离、速度和时长共同决定结果。

- **示例**

  ```ts
  import { createEdgeSwipe } from 'one-touch/recognizers'
  const plugin = createEdgeSwipe({ edge: 'right', boundary: 360 })
  ```

- **相关链接**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [包文档](../packages/recognizers.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/movement/edgeSwipe.ts)
