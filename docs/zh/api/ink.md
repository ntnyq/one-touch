---
outline: 2
pageClass: api-detail
---

# 笔迹 {#overview}

## createStroke() {#create-stroke}

将带时间戳的笔输入转换为笔画中心线。

- **导入** `one-touch/ink`、`@one-touch/ink`

- **类型**

  ```ts
  function createStroke(
    samples: readonly InkSample[],
    options?: BrushOptions,
  ): StrokePoint[]
  ```

- **参数**

  - `samples` 按时间排列的输入采样。
  - `options` 直径、平滑与渐细设置。

- **详细信息**

  根据压力和速度计算笔宽，必要时在渐细边界插入采样点。

- **示例**

  ```ts
  import { createStroke } from '@one-touch/ink'
  createStroke([{ x: 0, y: 0, time: 0, pressure: 1 }])[0]?.width // 6
  ```

- **相关链接**

  [InkSample](./ink.md#ink-sample) · [BrushOptions](./ink.md#brush-options) · [StrokePoint](./ink.md#stroke-point) · [包文档](../packages/ink.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/ink/src/core.ts)

## getStrokeOutline() {#get-stroke-outline}

根据中心线生成带圆形端帽的笔画轮廓。

- **导入** `one-touch/ink`、`@one-touch/ink`

- **类型**

  ```ts
  function getStrokeOutline(stroke: readonly StrokePoint[]): Point[]
  ```

- **参数**

  - `stroke` 包含直径和时间的中心线。

- **详细信息**

  转角采用圆角连接。闭合轮廓后按非零环绕规则填充，保留交叉处的笔迹。

- **示例**

  ```ts
  import { getStrokeOutline } from '@one-touch/ink'
  getStrokeOutline([{ x: 0, y: 0, time: 0, width: 4 }])
  ```

- **相关链接**

  [StrokePoint](./ink.md#stroke-point) · [Point](./math-geometry.md#point) · [包文档](../packages/ink.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/ink/src/core.ts)

## hitTestStroke() {#hit-test-stroke}

检查圆形橡皮擦是否接触笔画。

- **导入** `one-touch/ink`、`@one-touch/ink`

- **类型**

  ```ts
  function hitTestStroke(
    stroke: readonly StrokePoint[],
    center: Point,
    radius?: number,
  ): boolean
  ```

- **参数**

  - `stroke` 待检测的笔画。
  - `center` 笔画坐标系中的橡皮擦中心。
  - `radius` 非负的橡皮擦半径。

- **详细信息**

  覆盖内部或碰到边界均算命中，空笔画始终返回 `false`。

- **示例**

  ```ts
  import { hitTestStroke } from '@one-touch/ink'
  hitTestStroke([{ x: 0, y: 0, time: 0, width: 4 }], { x: 3, y: 0 }, 1)
  ```

- **相关链接**

  [StrokePoint](./ink.md#stroke-point) · [Point](./math-geometry.md#point) · [包文档](../packages/ink.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/ink/src/core.ts)

## replayStroke() {#replay-stroke}

将笔画回放到指定时间。

- **导入** `one-touch/ink`、`@one-touch/ink`

- **类型**

  ```ts
  function replayStroke(
    stroke: readonly StrokePoint[],
    elapsed: number,
  ): StrokePoint[]
  ```

- **参数**

  - `stroke` 完整笔画的中心线。
  - `elapsed` 从首个采样开始经过的毫秒数。

- **详细信息**

  时间落在两个样本之间时，对笔尖位置和笔宽进行插值。

- **示例**

  ```ts
  import { replayStroke } from '@one-touch/ink'
  replayStroke([{ x: 0, y: 0, time: 30, width: 2 }], 0)
  ```

- **相关链接**

  [StrokePoint](./ink.md#stroke-point) · [包文档](../packages/ink.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/ink/src/core.ts)

## InkSample {#ink-sample}

表示局部坐标中的一次笔输入。

- **导入** `one-touch/ink`、`@one-touch/ink`

- **类型**

  ```ts
  interface InkSample extends Point {
    readonly time: number
    readonly pressure?: number
  }
  ```

- **详细信息**

  将时间和可选压力与触点位置一起传入笔画计算。

- **成员**

  - `time` 采样时间。
  - `pressure` 可选的压力值。

- **示例**

  ```ts
  import type { InkSample } from 'one-touch/ink'

  const sample: InkSample = { x: 2, y: 4, time: 0, pressure: 0.4 }
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [包文档](../packages/ink.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/ink/src/core.ts)

## StrokePoint {#stroke-point}

描述滤波后的中心线采样点。

- **导入** `one-touch/ink`、`@one-touch/ink`

- **类型**

  ```ts
  interface StrokePoint extends Point {
    readonly time: number
    readonly width: number
  }
  ```

- **详细信息**

  `width` 为该位置的笔画直径。

- **成员**

  - `time` 采样时间。
  - `width` 该位置的笔画直径。

- **示例**

  ```ts
  import type { StrokePoint } from 'one-touch/ink'

  const radius = (point: StrokePoint) => point.width / 2
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [包文档](../packages/ink.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/ink/src/core.ts)

## BrushOptions {#brush-options}

控制笔画宽度和中心线处理。

- **导入** `one-touch/ink`、`@one-touch/ink`

- **类型**

  ```ts
  interface BrushOptions {
    readonly minWidth?: number
    readonly maxWidth?: number
    readonly speedScale?: number
    readonly taper?: number
    readonly smooth?: boolean
  }
  ```

- **详细信息**

  可设置宽度范围、速度响应、端部渐细和平滑参数。

- **成员**

  - `minWidth` 最小笔宽。
  - `maxWidth` 最大笔宽。
  - `speedScale` 速度对笔宽的影响。
  - `taper` 端部渐细范围。
  - `smooth` 是否平滑中心线。

- **示例**

  ```ts
  import type { BrushOptions } from 'one-touch/ink'

  const brush: BrushOptions = { minWidth: 1, maxWidth: 8, smooth: true }
  ```

- **相关链接**

  [包文档](../packages/ink.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/ink/src/core.ts)
