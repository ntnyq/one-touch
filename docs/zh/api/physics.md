---
outline: 2
pageClass: api-detail
---

# 惯性与摩擦 {#overview}

## createDecay() {#create-decay}

创建指数衰减的惯性采样器。

- **导入** `one-touch/physics`、`@one-touch/physics`

- **类型**

  ```ts
  function createDecay(
    from: number,
    velocity: number,
    options?: DecayOptions,
  ): (time: number) => MotionState
  ```

- **参数**

  - `from` 松手位置。
  - `velocity` 每毫秒的初始速度。
  - `options` 正衰减率和停止速度。

- **详细信息**

  传入松手后经过的毫秒数，得到当前位置和速度。

- **示例**

  ```ts
  import { createDecay } from 'one-touch/physics'
  const state = createDecay(0, 1)(100)
  ```

- **相关链接**

  [DecayOptions](./physics.md#decay-options) · [MotionState](./physics.md#motion-state) · [包文档](../packages/physics.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/core.ts)

## getDecayTarget() {#get-decay-target}

预测自由衰减的最终位置。

- **导入** `one-touch/physics`、`@one-touch/physics`

- **类型**

  ```ts
  function getDecayTarget(
    from: number,
    velocity: number,
    options?: DecayOptions,
  ): number
  ```

- **参数**

  - `from` 松手位置。
  - `velocity` 每毫秒的有符号速度。
  - `options` 衰减率和停止速度。

- **返回值**

  返回速度降到停止阈值时的位置。

- **示例**

  ```ts
  import { getDecayTarget } from 'one-touch/physics'
  getDecayTarget(0, 1) // 198
  ```

- **相关链接**

  [DecayOptions](./physics.md#decay-options) · [包文档](../packages/physics.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/inertia.ts)

## createInertia() {#create-inertia}

创建惯性运动采样器。

- **导入** `one-touch/physics`、`@one-touch/physics`

- **类型**

  ```ts
  function createInertia(
    from: number,
    velocity: number,
    options?: InertiaOptions,
  ): (time: number) => MotionState
  ```

- **参数**

  - `from` 松手位置。
  - `velocity` 每毫秒的有符号速度。
  - `options` 衰减设置、位置边界与吸附点。

- **详细信息**

  松手后自由滑行，必要时通过弹簧回到边界或吸附点。

- **示例**

  ```ts
  import { createInertia } from 'one-touch/physics'
  const sample = createInertia(120, 1.2, {
    min: 0,
    max: 600,
    snapPoints: [0, 200, 400, 600],
  })
  sample(2000).value // 400
  ```

- **相关链接**

  [InertiaOptions](./physics.md#inertia-options) · [MotionState](./physics.md#motion-state) · [包文档](../packages/physics.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/inertia.ts)

## createFriction() {#create-friction}

模拟恒定反向加速度下的减速运动。

- **导入** `one-touch/physics`、`@one-touch/physics`

- **类型**

  ```ts
  function createFriction(
    from: number,
    velocity: number,
    deceleration: number,
  ): (time: number) => MotionState
  ```

- **参数**

  - `from` 松手位置。
  - `velocity` 每毫秒的有符号速度。
  - `deceleration` 每平方毫秒的正减速度。

- **详细信息**

  按松手后经过的毫秒数采样，直至静止。

- **示例**

  ```ts
  import { createFriction } from 'one-touch/physics'
  createFriction(0, 2, 0.01)(200).value // 200
  ```

- **相关链接**

  [MotionState](./physics.md#motion-state) · [包文档](../packages/physics.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/motion.ts)

## createBounce() {#create-bounce}

模拟一维运动在两个边界间的反弹。

- **导入** `one-touch/physics`、`@one-touch/physics`

- **类型**

  ```ts
  function createBounce(
    from: number,
    velocity: number,
    options: BounceOptions,
  ): (time: number) => MotionState
  ```

- **参数**

  - `from` 边界内的初始位置。
  - `velocity` 每毫秒的有符号速度。
  - `options` 两个不同的边界及碰撞响应。

- **详细信息**

  按已经过的毫秒数采样，碰撞时返回反弹后的速度。

- **示例**

  ```ts
  import { createBounce } from 'one-touch/physics'
  createBounce(0, 1, { min: 0, max: 10 })(10).velocity // -0.5
  ```

- **相关链接**

  [BounceOptions](./physics.md#bounce-options) · [MotionState](./physics.md#motion-state) · [包文档](../packages/physics.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/motion.ts)

## DecayOptions {#decay-options}

配置速度指数衰减。

- **导入** `one-touch/physics`、`@one-touch/physics`

- **类型**

  ```ts
  interface DecayOptions {
    readonly friction?: number
    readonly restSpeed?: number
  }
  ```

- **详细信息**

  `friction` 为每毫秒的衰减率，`restSpeed` 表示停止速度阈值。

- **成员**

  - `friction` 每毫秒的衰减率。
  - `restSpeed` 每毫秒的停止速度阈值。

- **示例**

  ```ts
  import type { DecayOptions } from 'one-touch/physics'

  const options: DecayOptions = { friction: 0.005, restSpeed: 0.01 }
  ```

- **相关链接**

  [包文档](../packages/physics.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/types.ts)

## InertiaOptions {#inertia-options}

设置惯性边界和吸附点。

- **导入** `one-touch/physics`、`@one-touch/physics`

- **类型**

  ```ts
  interface InertiaOptions extends DecayOptions {
    readonly min?: number
    readonly max?: number
    readonly snapPoints?: readonly number[]
  }
  ```

- **详细信息**

  位置、上下界及目标点使用相同单位。

- **成员**

  - `min` 最小位置。
  - `max` 最大位置。
  - `snapPoints` 可选吸附目标。

- **示例**

  ```ts
  import type { InertiaOptions } from 'one-touch/physics'

  const options: InertiaOptions = {
    min: 0,
    max: 200,
    snapPoints: [0, 100, 200],
  }
  ```

- **相关链接**

  [DecayOptions](./physics.md#decay-options) · [包文档](../packages/physics.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/types.ts)

## BounceOptions {#bounce-options}

配置碰撞边界和反弹时保留的速度比例。

- **导入** `one-touch/physics`、`@one-touch/physics`

- **类型**

  ```ts
  interface BounceOptions {
    readonly min: number
    readonly max: number
    readonly restitution?: number
    readonly restSpeed?: number
  }
  ```

- **详细信息**

  `restSpeed` 指定停止速度。

- **成员**

  - `min` 较小的边界位置。
  - `max` 较大的边界位置。
  - `restitution` 碰撞后保留的速度比例。
  - `restSpeed` 停止速度阈值。

- **示例**

  ```ts
  import type { BounceOptions } from 'one-touch/physics'

  const options: BounceOptions = { min: 0, max: 300, restitution: 0.6 }
  ```

- **相关链接**

  [包文档](../packages/physics.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/types.ts)

## MotionState {#motion-state}

表示一个时刻的标量运动状态。

- **导入** `one-touch/physics`、`@one-touch/physics`

- **类型**

  ```ts
  interface MotionState {
    readonly value: number
    readonly velocity: number
    readonly isDone: boolean
  }
  ```

- **详细信息**

  读取数值、带符号速度和完成标志以更新渲染。

- **成员**

  - `value` 当前位置。
  - `velocity` 每毫秒的有符号速度。
  - `isDone` 是否可以停止采样。

- **示例**

  ```ts
  import type { MotionState } from 'one-touch/physics'

  const render = (state: MotionState) => state.value
  ```

- **相关链接**

  [包文档](../packages/physics.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/physics/src/types.ts)
