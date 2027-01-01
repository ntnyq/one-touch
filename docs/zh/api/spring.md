---
outline: 2
pageClass: api-detail
---

# 弹簧与插值 {#overview}

## createSpring() {#create-spring}

创建临界阻尼弹簧采样器。

- **导入** `one-touch/physics`、`@one-touch/physics`

- **类型**

  ```ts
  function createSpring(
    from: number,
    to: number,
    options?: SpringOptions,
  ): (time: number) => MotionState
  ```

- **参数**

  - `from` 初始位置。
  - `to` 目标位置。
  - `options` 初速度与稳定条件。

- **详细信息**

  根据已经过的毫秒数计算向目标回归的位置和速度。

- **示例**

  ```ts
  import { createSpring } from 'one-touch/physics'
  const state = createSpring(110, 100)(1000)
  ```

- **相关链接**

  [SpringOptions](./spring.md#spring-options) · [MotionState](./physics.md#motion-state) · [包文档](../packages/physics.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/core.ts)

## createSpring2D() {#create-spring2-d}

使用同一时钟采样两条临界阻尼弹簧。

- **导入** `one-touch/physics`、`@one-touch/physics`

- **类型**

  ```ts
  function createSpring2D(
    from: MotionVector,
    to: MotionVector,
    options?: Spring2DOptions,
  ): (time: number) => {
    value: {
      x: number
      y: number
    }
    velocity: {
      x: number
      y: number
    }
    isDone: boolean
  }
  ```

- **参数**

  - `from` 初始坐标。
  - `to` 目标坐标。
  - `options` 两轴初始速度与共用容差。

- **详细信息**

  两个轴都稳定后才标记完成。

- **示例**

  ```ts
  import { createSpring2D } from 'one-touch/physics'
  createSpring2D({ x: 0, y: 1 }, { x: 4, y: 8 })(2000).value // { x: 4, y: 8 }
  ```

- **相关链接**

  [MotionVector](./spring.md#motion-vector) · [Spring2DOptions](./spring.md#spring2-d-options) · [包文档](../packages/physics.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/core.ts)

## createTween() {#create-tween}

按持续时间和缓动函数插值。

- **导入** `one-touch/physics`、`@one-touch/physics`

- **类型**

  ```ts
  function createTween(
    from: number,
    to: number,
    options: TweenOptions,
  ): (time: number) => MotionState
  ```

- **参数**

  - `from` 初始位置。
  - `to` 最终位置。
  - `options` 持续时间与可选的缓动函数。

- **详细信息**

  每次采样返回位置和以每毫秒为单位的速度。

- **示例**

  ```ts
  import { createTween } from 'one-touch/physics'
  createTween(0, 10, { duration: 100 })(50).value // 5
  ```

- **相关链接**

  [TweenOptions](./spring.md#tween-options) · [MotionState](./physics.md#motion-state) · [包文档](../packages/physics.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/core.ts)

## createFollow() {#create-follow}

平滑跟随持续变化的目标。

- **导入** `one-touch/physics`、`@one-touch/physics`

- **类型**

  ```ts
  function createFollow(
    from: number,
    halfLife: number,
  ): (target: number, deltaMs: number) => number
  ```

- **参数**

  - `from` 初始位置。
  - `halfLife` 目标差距减半所需的正毫秒数。

- **详细信息**

  每步传入新目标和距上一次更新的毫秒数，函数保留上次运动状态。

- **示例**

  ```ts
  import { createFollow } from 'one-touch/physics'
  createFollow(0, 50)(10, 50) // 5
  ```

- **相关链接**

  [包文档](../packages/physics.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/motion.ts)

## SpringOptions {#spring-options}

配置临界阻尼弹簧。

- **导入** `one-touch/physics`、`@one-touch/physics`

- **类型**

  ```ts
  interface SpringOptions {
    readonly velocity?: number
    readonly frequency?: number
    readonly restSpeed?: number
    readonly restDistance?: number
  }
  ```

- **详细信息**

  可指定初速度和角频率，并用速度与距离容差判断是否稳定。

- **成员**

  - `velocity` 初始速度。
  - `frequency` 角频率，单位为弧度每毫秒。
  - `restSpeed` 停止速度阈值。
  - `restDistance` 允许的剩余距离。

- **示例**

  ```ts
  import type { SpringOptions } from 'one-touch/physics'

  const options: SpringOptions = { frequency: 0.02, velocity: 0.1 }
  ```

- **相关链接**

  [包文档](../packages/physics.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/types.ts)

## Spring2DOptions {#spring2-d-options}

配置二维弹簧。

- **导入** `one-touch/physics`、`@one-touch/physics`

- **类型**

  ```ts
  interface Spring2DOptions extends Omit<SpringOptions, 'velocity'> {
    readonly velocity?: MotionVector
  }
  ```

- **详细信息**

  两个方向共用弹簧参数，可分别设置初速度。

- **成员**

  - `velocity` 横向与纵向初始速度。

- **示例**

  ```ts
  import type { Spring2DOptions } from 'one-touch/physics'

  const options: Spring2DOptions = { velocity: { x: 0.3, y: 0 } }
  ```

- **相关链接**

  [SpringOptions](./spring.md#spring-options) · [MotionVector](./spring.md#motion-vector) · [包文档](../packages/physics.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/types.ts)

## TweenOptions {#tween-options}

设置标量插值的持续时间和缓动函数。

- **导入** `one-touch/physics`、`@one-touch/physics`

- **类型**

  ```ts
  interface TweenOptions {
    readonly duration: number
    readonly easing?: (progress: number) => number
  }
  ```

- **详细信息**

  缓动函数负责映射播放进度。

- **成员**

  - `duration` 动画时长，单位为毫秒。
  - `easing` 从时间进度到插值进度的映射。

- **示例**

  ```ts
  import type { TweenOptions } from 'one-touch/physics'

  const options: TweenOptions = { duration: 300, easing: t => t * t }
  ```

- **相关链接**

  [包文档](../packages/physics.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/types.ts)

## MotionVector {#motion-vector}

表示二维位置或速度。

- **导入** `one-touch/physics`、`@one-touch/physics`

- **类型**

  ```ts
  interface MotionVector {
    readonly x: number
    readonly y: number
  }
  ```

- **详细信息**

  通过 `x` 和 `y` 分别读取两个方向的分量。

- **成员**

  - `x` 水平分量。
  - `y` 垂直分量。

- **示例**

  ```ts
  import type { MotionVector } from 'one-touch/physics'

  const velocity: MotionVector = { x: 0.2, y: -0.1 }
  ```

- **相关链接**

  [包文档](../packages/physics.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/types.ts)
