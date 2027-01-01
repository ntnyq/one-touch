---
outline: 2
pageClass: api-detail
---

# 轨迹识别 {#overview}

## createCircle() {#create-circle}

识别从任意角度起笔的近似圆形轨迹。

- **导入** `one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  function createCircle(
    options?: AdvancedOptions['circle'],
  ): ReturnType<typeof import('one-touch/recognizers').createCircle>
  ```

- **参数**

  | 选项           | 默认值 | 说明                     |
  | -------------- | ------ | ------------------------ |
  | `minRadius`    | `12`   | 最小半径                 |
  | `maxGap`       | `0.5`  | 允许的首尾间隙与半径之比 |
  | `maxDeviation` | `0.18` | 最大径向偏差与半径之比   |

- **返回值**

  返回 `circle` 识别器插件，可传给 [createManager()](./manager.md#create-manager)。

- **事件**

  `circle`

- **详细信息**

  抬起时检查半径、首尾间隙与圆形偏差，匹配后发出 `circle`。

- **示例**

  ```ts
  import { createCircle } from 'one-touch/recognizers'
  const circle = createCircle({ minRadius: 20 })
  ```

- **相关链接**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [包文档](../packages/recognizers.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/movement/path.ts)

## createPathGesture() {#create-path-gesture}

将单指轨迹与有序折线模板匹配。

- **导入** `one-touch/recognizers`、`@one-touch/recognizers`

- **类型**

  ```ts
  function createPathGesture(
    options: NonNullable<AdvancedOptions['pathGesture']>,
  ): ReturnType<typeof import('one-touch/recognizers').createPathGesture>
  ```

- **参数**

  | 选项        | 默认值 | 说明                         |
  | ----------- | ------ | ---------------------------- |
  | `template`  | `必填` | 有序顶点，折线总长度须大于零 |
  | `minLength` | `24`   | 轨迹最短长度                 |
  | `maxError`  | `0.06` | 归一化后的最大均方根距离     |

- **返回值**

  返回 `pathGesture` 识别器插件，可传给 [createManager()](./manager.md#create-manager)。

- **事件**

  `pathGesture`

- **详细信息**

  允许平移和等比缩放，抬起时检查路径长度和匹配误差。

- **示例**

  ```ts
  import { createPathGesture } from 'one-touch/recognizers'
  const right = createPathGesture({
    template: [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ],
  })
  ```

- **相关链接**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [包文档](../packages/recognizers.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/movement/path.ts)
