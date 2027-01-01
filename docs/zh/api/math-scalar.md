---
outline: 2
pageClass: api-detail
---

# 插值与角度 {#overview}

## lerp() {#lerp}

在两个端点之间进行线性插值。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  function lerp(start: number, end: number, t: number): number
  ```

- **参数**

  - `start` 进度为零时的值。
  - `end` 进度为一时的值。
  - `t` 允许超出单位区间的进度。

- **详细信息**

  进度为零或一时分别返回起点或终点，超出范围时继续外推。

- **示例**

  ```ts
  import { lerp } from 'one-touch/math'
  lerp(10, 20, 0.5) // 15
  ```

- **相关链接**

  [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/scalar.ts)

## inverseLerp() {#inverse-lerp}

求给定值在有向区间内的相对进度。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  function inverseLerp(start: number, end: number, value: number): number
  ```

- **参数**

  - `start` 起始值。
  - `end` 终止值。
  - `value` 要定位的数值。

- **详细信息**

  允许反向区间及超出范围的值，端点重合时返回零。

- **示例**

  ```ts
  import { inverseLerp } from 'one-touch/math'
  inverseLerp(10, 0, 8) // 0.2
  ```

- **相关链接**

  [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/scalar.ts)

## mapRange() {#map-range}

将数值从一个区间映射到另一个区间。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  function mapRange(
    value: number,
    inStart: number,
    inEnd: number,
    outStart: number,
    outEnd: number,
  ): number
  ```

- **参数**

  - `value` 输入值。
  - `inStart` 输入区间起点。
  - `inEnd` 输入区间终点。
  - `outStart` 输出区间起点。
  - `outEnd` 输出区间终点。

- **详细信息**

  保留相对进度并允许外推，输入区间退化时返回输出起点。

- **示例**

  ```ts
  import { mapRange } from 'one-touch/math'
  mapRange(25, 0, 100, 0, 1) // 0.25
  ```

- **相关链接**

  [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/scalar.ts)

## normalizeAngle() {#normalize-angle}

将角度归一化到半开区间 [-180, 180)。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  function normalizeAngle(angle: number): number
  ```

- **参数**

  - `angle` 包含完整圈数的角度。

- **详细信息**

  输入输出均使用度，正方向为顺时针。

- **示例**

  ```ts
  import { normalizeAngle } from 'one-touch/math'
  normalizeAngle(270) // -90
  ```

- **相关链接**

  [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/scalar.ts)

## getAngleDelta() {#get-angle-delta}

计算从起始角到目标角的最短有符号转角。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  function getAngleDelta(from: number, to: number): number
  ```

- **参数**

  - `from` 上次角度。
  - `to` 当前角度。

- **详细信息**

  结果以度表示，范围为 [-180, 180)。

- **示例**

  ```ts
  import { getAngleDelta } from 'one-touch/math'
  getAngleDelta(179, -179) // 2
  ```

- **相关链接**

  [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/scalar.ts)

## TURN_DEGREES {#turn-degrees}

定义半圈和整圈对应的度数。

- **导入** `@one-touch/math`

- **类型**

  ```ts
  const TURN_DEGREES: {
    readonly half: 180
    readonly full: 360
  }
  ```

- **详细信息**

  用于角度换算和有符号旋转计算，仅由独立数学包导出。

- **示例**

  ```ts
  import { TURN_DEGREES } from '@one-touch/math'

  console.log(TURN_DEGREES.full)
  ```

- **相关链接**

  [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/constants.ts)
