---
outline: 2
pageClass: api-detail
---

# 点击与长按 {#overview}

## createTap() {#create-tap}

创建识别点击、单击和双击的插件。

- **导入** `one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  type TapPlugin = ReturnType<typeof import('one-touch/recognizers').createTap>

  function createTap(options?: GestureOptionsMap['tap']): TapPlugin
  ```

- **参数**

  | 选项                 | 默认值 | 说明                                     |
  | -------------------- | ------ | ---------------------------------------- |
  | `minDuration`        | `0`    | 最短按压时长，单位为毫秒                 |
  | `maxDuration`        | `250`  | 最长按压时长，单位为毫秒                 |
  | `tolerance`          | `10`   | 相对起点的最大位移，使用输入坐标单位     |
  | `doubleTap.interval` | `300`  | 两次抬起的最大间隔，单位为毫秒           |
  | `doubleTap.distance` | `24`   | 两次抬起位置的最大距离，使用输入坐标单位 |

- **返回值**

  返回名为 `tap` 的识别器插件，可传入 `createManager` 的 `plugins` 数组。

- **详细信息**

  显式注册 `createTap()` 时，通过 `options.tap.doubleTap` 设置双击条件。内置预设保留顶层 `doubleTap`。两种入口均可调用 `updateOptions({ tap: { doubleTap: { distance: 16 } } })` 更新距离并保留原有间隔。

  每次满足条件的抬起都会立即触发 `tap`。若只想响应单击，请监听 `singleTap`。等待期间若第二次点击同时满足时间和距离限制，则触发 `doubleTap`，取消待处理的单击。若第二次点击距离过远，第一次单击立即确认，第二次重新开始计时。

  位移一旦超过容差，即使移回起点也会取消本次点击。已经触发长按或进入拖动状态的触点抬起时会跳过点击。

- **示例**

  ```ts
  import { createManager } from 'one-touch/manager'
  import { createTap } from 'one-touch/recognizers'

  const manager = createManager({
    plugins: [createTap({ doubleTap: { interval: 250 } })],
  })
  manager.subscribe('singleTap', frame => console.log('select', frame.center))
  manager.subscribe('doubleTap', frame => console.log('zoom', frame.center))
  ```

- **相关链接**

  [createManager()](./manager.md#create-manager) · [GestureFrame](./core.md#gesture-frame) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/press/tap.ts)

## createMultiTap() {#create-multi-tap}

识别一组连续且位置接近的点击。

- **导入** `one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  function createMultiTap(
    options?: AdvancedOptions['multiTap'],
  ): ReturnType<typeof import('one-touch/recognizers').createMultiTap>
  ```

- **参数**

  | 选项          | 默认值 | 说明                           |
  | ------------- | ------ | ------------------------------ |
  | `minDuration` | `0`    | 最短按压时间（毫秒）           |
  | `maxDuration` | `250`  | 最长按压时间（毫秒）           |
  | `tolerance`   | `10`   | 允许偏离起点的距离             |
  | `interval`    | `300`  | 相邻两次点击的最大间隔（毫秒） |
  | `distance`    | `24`   | 相邻点击的最大距离             |
  | `count`       | `3`    | 连续点击次数                   |

- **返回值**

  返回 `multiTap` 识别器插件，可传给 [createManager()](./manager.md#create-manager)。

- **事件**

  `multiTap`

- **详细信息**

  计数完成后重新开始。与长按共用时先安装长按识别器，以便长按成立后清除点击记录。

- **示例**

  ```ts
  import { createMultiTap } from 'one-touch/recognizers'
  const plugin = createMultiTap({ count: 3 })
  ```

- **相关链接**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [包文档](../packages/recognizers.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/press/taps.ts)

## createLongPress() {#create-long-press}

识别静止长按。

- **导入** `one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  function createLongPress(
    options?: BuiltinOptions['longPress'],
  ): ReturnType<typeof import('one-touch/recognizers').createLongPress>
  ```

- **参数**

  | 选项        | 默认值 | 说明                     |
  | ----------- | ------ | ------------------------ |
  | `delay`     | `500`  | 激活前的等待时间（毫秒） |
  | `tolerance` | `10`   | 允许偏离起点的距离       |

- **返回值**

  返回 `longPress` 识别器插件，可传给 [createManager()](./manager.md#create-manager)。

- **事件**

  `longPress`

- **详细信息**

  持续按压达到时长阈值后触发长按，并阻止同一次按压在松手时触发点击。

- **示例**

  ```ts
  import { createLongPress } from 'one-touch/recognizers'
  const hold = createLongPress({ delay: 600 })
  ```

- **相关链接**

  [BuiltinOptions](./plugin-options.md#builtin-options) · [包文档](../packages/recognizers.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/press/longPress.ts)

## createPressRepeat() {#create-press-repeat}

在单指持续按压时重复触发事件。

- **导入** `one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  function createPressRepeat(
    options?: AdvancedOptions['pressRepeat'],
  ): ReturnType<typeof import('one-touch/recognizers').createPressRepeat>
  ```

- **参数**

  | 选项        | 默认值 | 说明                     |
  | ----------- | ------ | ------------------------ |
  | `delay`     | `500`  | 激活前的等待时间（毫秒） |
  | `tolerance` | `10`   | 允许偏离起点的距离       |
  | `interval`  | `100`  | 重复间隔（毫秒）         |

- **返回值**

  返回 `pressRepeat` 识别器插件，可传给 [createManager()](./manager.md#create-manager)。

- **事件**

  `pressRepeat`

- **详细信息**

  超过初始等待时间后按间隔重复，触点需始终保持在容差范围内。

- **示例**

  ```ts
  import { createPressRepeat } from 'one-touch/recognizers'
  const plugin = createPressRepeat({ interval: 80 })
  ```

- **相关链接**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [包文档](../packages/recognizers.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/press/holds.ts)

## createForcePress() {#create-force-press}

识别达到指定压力的按压。

- **导入** `one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  function createForcePress(
    options?: AdvancedOptions['forcePress'],
  ): ReturnType<typeof import('one-touch/recognizers').createForcePress>
  ```

- **参数**

  | 选项       | 默认值 | 说明                             |
  | ---------- | ------ | -------------------------------- |
  | `pressure` | `0.75` | 归一化压力下限，大于零且不超过一 |

- **返回值**

  返回 `forcePress` 识别器插件，可传给 [createManager()](./manager.md#create-manager)。

- **事件**

  `forcePress`

- **详细信息**

  活动触点报告的压力达到阈值时触发一次。

- **示例**

  ```ts
  import { createForcePress } from 'one-touch/recognizers'
  const press = createForcePress({ pressure: 0.8 })
  ```

- **相关链接**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [包文档](../packages/recognizers.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/activation.ts)

## createLongPressPan() {#create-long-press-pan}

在长按计时结束时启动拖动。

- **导入** `one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  function createLongPressPan(
    options?: AdvancedOptions['longPressPan'],
  ): ReturnType<typeof import('one-touch/recognizers').createLongPressPan>
  ```

- **参数**

  | 选项        | 默认值 | 说明                     |
  | ----------- | ------ | ------------------------ |
  | `delay`     | `500`  | 激活前的等待时间（毫秒） |
  | `tolerance` | `10`   | 允许偏离起点的距离       |

- **返回值**

  返回 `longPressPan` 识别器插件，可传给 [createManager()](./manager.md#create-manager)。

- **事件**

  `longPressPanStart`, `longPressPan`, `longPressPanEnd`, `longPressPanCancel`

- **详细信息**

  用于先按住选中对象，再移动对象的交互。

- **示例**

  ```ts
  import { createLongPressPan } from 'one-touch/recognizers'
  const plugin = createLongPressPan({ delay: 350 })
  ```

- **相关链接**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [包文档](../packages/recognizers.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/press/holds.ts)

## createDoubleTapPan() {#create-double-tap-pan}

在首次短按后的第二次接触中识别拖动。

- **导入** `one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  function createDoubleTapPan(
    options?: AdvancedOptions['doubleTapPan'],
  ): ReturnType<typeof import('one-touch/recognizers').createDoubleTapPan>
  ```

- **参数**

  | 选项          | 默认值 | 说明                           |
  | ------------- | ------ | ------------------------------ |
  | `minDuration` | `0`    | 最短按压时间（毫秒）           |
  | `maxDuration` | `250`  | 最长按压时间（毫秒）           |
  | `tolerance`   | `10`   | 允许偏离起点的距离             |
  | `interval`    | `300`  | 相邻两次点击的最大间隔（毫秒） |
  | `distance`    | `24`   | 相邻点击的最大距离             |
  | `threshold`   | `8`    | 最小激活距离                   |

- **返回值**

  返回 `doubleTapPan` 识别器插件，可传给 [createManager()](./manager.md#create-manager)。

- **事件**

  `doubleTapPanStart`, `doubleTapPan`, `doubleTapPanEnd`, `doubleTapPanCancel`

- **详细信息**

  第二次按下需满足两次点击的时间和位置限制。

- **示例**

  ```ts
  import { createDoubleTapPan } from 'one-touch/recognizers'
  const plugin = createDoubleTapPan({ threshold: 5 })
  ```

- **相关链接**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [包文档](../packages/recognizers.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/press/taps.ts)

## createLongPressZoom() {#create-long-press-zoom}

在长按后通过垂直拖动缩放。

- **导入** `one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  function createLongPressZoom(
    options?: AdvancedOptions['longPressZoom'],
  ): ReturnType<typeof import('one-touch/recognizers').createLongPressZoom>
  ```

- **参数**

  | 选项                  | 默认值 | 说明                     |
  | --------------------- | ------ | ------------------------ |
  | `delay`               | `500`  | 激活前的等待时间（毫秒） |
  | `tolerance`           | `10`   | 允许偏离起点的距离       |
  | `distancePerDoubling` | `100`  | 向上移动使倍率翻倍的距离 |

- **返回值**

  返回 `longPressZoom` 识别器插件，可传给 [createManager()](./manager.md#create-manager)。

- **事件**

  `longPressZoomStart`, `longPressZoom`, `longPressZoomEnd`, `longPressZoomCancel`

- **详细信息**

  使用长按位置作为缩放中心，按翻倍所需的移动距离控制灵敏度。

- **示例**

  ```ts
  import { createLongPressZoom } from 'one-touch/recognizers'
  const zoom = createLongPressZoom({ delay: 400, distancePerDoubling: 80 })
  ```

- **相关链接**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [包文档](../packages/recognizers.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/transform/zoom.ts)
