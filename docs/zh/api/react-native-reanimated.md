---
outline: 2
pageClass: api-detail
---

# Reanimated {#overview}

## createReanimatedAdapter() {#create-reanimated-adapter}

创建原生手势和动画适配器。

- **导入** `one-touch/react-native-reanimated`、`@one-touch/react-native-reanimated`

- **类型**

  ```ts
  function createReanimatedAdapter<
    Pan extends NativeBuilder<PanSample>,
    Pinch extends NativeBuilder<PinchSample>,
    Rotation extends NativeBuilder<RotationSample>,
  >(
    runtime: NativeAnimationRuntime & {
      Gesture: {
        Pan: () => Pan
        Pinch: () => Pinch
        Rotation: () => Rotation
      }
    },
  ): {
    pan(options: NativePanOptions): Pan
    pinch(options: NativeMotion): Pinch
    rotation(options: NativeMotion): Rotation
  }
  ```

- **参数**

  - `runtime` 原生手势构建器、动画函数和工作线程函数检查器。

- **返回值**

  返回的工厂保留原生手势类型，逐帧更新在工作线程中执行。

- **示例**

  ```ts
  import { createReanimatedAdapter } from 'one-touch/react-native-reanimated'
  import { Gesture } from 'react-native-gesture-handler'
  import {
    makeMutable,
    cancelAnimation,
    withSpring,
    withDecay,
  } from 'react-native-reanimated'
  import { isWorkletFunction } from 'react-native-worklets'
  const native = createReanimatedAdapter({
    Gesture,
    makeMutable,
    cancelAnimation,
    withSpring,
    withDecay,
    isWorkletFunction,
  })
  const x = makeMutable(0)
  const drag = native.pan({ x: { position: x, min: -100, max: 100 } })
  ```

- **相关链接**

  [NativeAnimationRuntime](./react-native-reanimated.md#native-animation-runtime) · [NativePanOptions](./react-native-reanimated.md#native-pan-options) · [NativeMotion](./react-native-reanimated.md#native-motion) · [包文档](../packages/react-native-reanimated.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/react-native-reanimated/src/adapter.ts)

## NativeSharedValue {#native-shared-value}

描述数值型共享值的最小接口。

- **导入** `one-touch/react-native-reanimated`、`@one-touch/react-native-reanimated`

- **类型**

  ```ts
  interface NativeSharedValue {
    value: number
  }
  ```

- **详细信息**

  在工作线程函数中读写 `value`。

- **成员**

  - `value` 工作线程可读写的数值。

- **示例**

  ```ts
  import type { NativeSharedValue } from 'one-touch/react-native-reanimated'

  function reset(x: NativeSharedValue) {
    'worklet'
    x.value = 0
  }
  ```

- **相关链接**

  [包文档](../packages/react-native-reanimated.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/react-native-reanimated/src/types.ts)

## NativeMotion {#native-motion}

配置一个独立动画属性。

- **导入** `one-touch/react-native-reanimated`、`@one-touch/react-native-reanimated`

- **类型**

  ```ts
  interface NativeMotion {
    position: NativeSharedValue
    min: number
    max: number
    overscroll?: number
    snapPoints?: readonly number[]
    decay?: boolean
  }
  ```

- **详细信息**

  位置和速度使用原生单位，可指定边界、越界策略和吸附点。

- **成员**

  - `position` 动画使用的共享位置。
  - `min` 位置下限。
  - `max` 位置上限。
  - `overscroll` 越界响应。
  - `snapPoints` 吸附目标。
  - `decay` 惯性衰减配置。

- **示例**

  ```ts
  import type { NativeMotion } from 'one-touch/react-native-reanimated'

  type Position = NativeMotion['position']
  ```

- **相关链接**

  [NativeSharedValue](./react-native-reanimated.md#native-shared-value) · [包文档](../packages/react-native-reanimated.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/react-native-reanimated/src/types.ts)

## NativePanOptions {#native-pan-options}

分别配置水平和垂直拖动。

- **导入** `one-touch/react-native-reanimated`、`@one-touch/react-native-reanimated`

- **类型**

  ```ts
  interface NativePanOptions {
    x?: NativeMotion
    y?: NativeMotion
  }
  ```

- **详细信息**

  省略的轴保持原值。

- **成员**

  - `x` 水平运动策略。
  - `y` 垂直运动策略。

- **示例**

  ```ts
  import type { NativePanOptions } from 'one-touch/react-native-reanimated'

  type Horizontal = NativePanOptions['x']
  ```

- **相关链接**

  [NativeMotion](./react-native-reanimated.md#native-motion) · [包文档](../packages/react-native-reanimated.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/react-native-reanimated/src/types.ts)

## NativeAnimationRuntime {#native-animation-runtime}

定义宿主提供的动画运行时。

- **导入** `one-touch/react-native-reanimated`、`@one-touch/react-native-reanimated`

- **类型**

  ```ts
  interface NativeAnimationRuntime {
    makeMutable(initial: number): NativeSharedValue
    cancelAnimation(position: NativeSharedValue): void
    withSpring(
      target: number,
      options: {
        velocity: number
        overshootClamping: true
      },
    ): number
    withDecay(options: { velocity: number; clamp: [number, number] }): number
    isWorkletFunction(value: unknown): boolean
  }
  ```

- **详细信息**

  由原生环境注入 Reanimated 和 Worklets 函数，供共享适配逻辑调用。

- **成员**

  - `makeMutable` 创建共享值。
  - `cancelAnimation` 取消现有动画。
  - `withSpring` 创建弹簧动画。
  - `withDecay` 创建衰减动画。
  - `isWorkletFunction` 检查函数能否在工作线程执行。

- **示例**

  ```ts
  import type { NativeAnimationRuntime } from 'one-touch/react-native-reanimated'

  type Cancel = NativeAnimationRuntime['cancelAnimation']
  ```

- **相关链接**

  [NativeSharedValue](./react-native-reanimated.md#native-shared-value) · [包文档](../packages/react-native-reanimated.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/react-native-reanimated/src/types.ts)
