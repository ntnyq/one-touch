---
outline: 2
pageClass: api-detail
---

# 滑块与摇杆 {#overview}

## createRange() {#create-range}

计算单滑块或双滑块的值。

- **导入** `one-touch/interactions`、`@one-touch/interactions`

- **类型**

  ```ts
  function createRange(options: RangeOptions): {
    (value: number, progress: number): number
    (
      value: readonly [number, number],
      progress: number,
      thumb: 0 | 1,
    ): [number, number]
  }
  ```

- **参数**

  - `options` 有限的上下界和可选步长。

- **详细信息**

  使用归一化轨道位置更新指定滑块，双滑块移动时保持原有顺序。

- **示例**

  ```ts
  import { createRange } from 'one-touch/interactions'
  createRange({ min: 0, max: 10 })([2, 8], 0.9, 0) // [8,8]
  ```

- **相关链接**

  [RangeOptions](./controls.md#range-options) · [包文档](../packages/interactions.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/controls.ts)

## createJoystick() {#create-joystick}

将圆形区域内的拖动转换为摇杆输入。

- **导入** `one-touch/interactions`、`@one-touch/interactions`

- **类型**

  ```ts
  function createJoystick(options: JoystickOptions): (
    center: Point,
    pointer: Point,
  ) => {
    strength: number
    angle: number
    vector: {
      x: number
      y: number
    }
  }
  ```

- **参数**

  - `options` 活动半径与中心死区。

- **详细信息**

  传入中心和指针坐标，得到归一化向量、强度和顺时针角度。

- **示例**

  ```ts
  import { createJoystick } from 'one-touch/interactions'
  createJoystick({ radius: 10 })({ x: 0, y: 0 }, { x: 0, y: 20 }).angle // 90
  ```

- **相关链接**

  [JoystickOptions](./controls.md#joystick-options) · [Point](./math-geometry.md#point) · [包文档](../packages/interactions.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/controls.ts)

## RangeOptions {#range-options}

定义滑块的闭区间和步长。

- **导入** `one-touch/interactions`、`@one-touch/interactions`

- **类型**

  ```ts
  interface RangeOptions {
    readonly min: number
    readonly max: number
    readonly step?: number
  }
  ```

- **详细信息**

  最小值和最大值均可取到。

- **成员**

  - `min` 最小值。
  - `max` 最大值。
  - `step` 滑块步长。

- **示例**

  ```ts
  import type { RangeOptions } from 'one-touch/interactions'

  const options: RangeOptions = { min: 0, max: 100, step: 5 }
  ```

- **相关链接**

  [包文档](../packages/interactions.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/types.ts)

## JoystickOptions {#joystick-options}

设置圆形摇杆的半径和中心死区。

- **导入** `one-touch/interactions`、`@one-touch/interactions`

- **类型**

  ```ts
  interface JoystickOptions {
    readonly radius: number
    readonly deadZone?: number
  }
  ```

- **详细信息**

  两个参数使用同一局部坐标系。

- **成员**

  - `radius` 最大活动半径。
  - `deadZone` 中心无响应半径。

- **示例**

  ```ts
  import type { JoystickOptions } from 'one-touch/interactions'

  const options: JoystickOptions = { radius: 60, deadZone: 4 }
  ```

- **相关链接**

  [包文档](../packages/interactions.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/types.ts)
