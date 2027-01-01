---
outline: 2
pageClass: api-detail
---

# Reanimated {#overview}

## createReanimatedAdapter() {#create-reanimated-adapter}

Build native recognizers without routing per-frame updates through React.

- **Import** `one-touch/react-native-reanimated`, `@one-touch/react-native-reanimated`

- **Type**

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

- **Parameters**

  - `runtime` — Gesture Handler builders, Reanimated primitives and Worklets guard.

- **Returns**

  Factories preserving the concrete native gesture types for composition.

- **Example**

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

- **See also**

  [NativeAnimationRuntime](./react-native-reanimated.md#native-animation-runtime) · [NativePanOptions](./react-native-reanimated.md#native-pan-options) · [NativeMotion](./react-native-reanimated.md#native-motion) · [Package guide](../packages/react-native-reanimated.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/react-native-reanimated/src/adapter.ts)

## NativeSharedValue {#native-shared-value}

Numeric subset of a Reanimated shared value, read and written only inside worklets.

- **Import** `one-touch/react-native-reanimated`, `@one-touch/react-native-reanimated`

- **Type**

  ```ts
  interface NativeSharedValue {
    value: number
  }
  ```

- **Members**

  - `value` Current position, scale or angle in radians.

- **Example**

  ```ts
  import type { NativeSharedValue } from 'one-touch/react-native-reanimated'

  function reset(x: NativeSharedValue) {
    'worklet'
    x.value = 0
  }
  ```

- **See also**

  [Package guide](../packages/react-native-reanimated.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/react-native-reanimated/src/types.ts)

## NativeMotion {#native-motion}

One independent animated property. Positions and velocities use native units.

- **Import** `one-touch/react-native-reanimated`, `@one-touch/react-native-reanimated`

- **Type**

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

- **Members**

  - `position` Shared value owned by the mounted view.
  - `min` Finite lower bound, strictly positive for pinch.
  - `max` Finite upper bound.
  - `overscroll` Resistance extent past either boundary. Zero clamps immediately.
  - `snapPoints` Spring to the nearest listed value on release, taking precedence over decay.
  - `decay` Continue within the bounds using native velocity in units per second.

- **Example**

  ```ts
  import type { NativeMotion } from 'one-touch/react-native-reanimated'

  type Position = NativeMotion['position']
  ```

- **See also**

  [NativeSharedValue](./react-native-reanimated.md#native-shared-value) · [Package guide](../packages/react-native-reanimated.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/react-native-reanimated/src/types.ts)

## NativePanOptions {#native-pan-options}

Horizontal and vertical motion policies. Omit an axis to leave it untouched.

- **Import** `one-touch/react-native-reanimated`, `@one-touch/react-native-reanimated`

- **Type**

  ```ts
  interface NativePanOptions {
    x?: NativeMotion
    y?: NativeMotion
  }
  ```

- **Members**

  - `x` Horizontal displacement in layout points.
  - `y` Vertical displacement in layout points.

- **Example**

  ```ts
  import type { NativePanOptions } from 'one-touch/react-native-reanimated'

  type Horizontal = NativePanOptions['x']
  ```

- **See also**

  [NativeMotion](./react-native-reanimated.md#native-motion) · [Package guide](../packages/react-native-reanimated.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/react-native-reanimated/src/types.ts)

## NativeAnimationRuntime {#native-animation-runtime}

Host functions supplied from Reanimated and Worklets, without importing native modules on other platforms.

- **Import** `one-touch/react-native-reanimated`, `@one-touch/react-native-reanimated`

- **Type**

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

- **Members**

  - `makeMutable` Allocate UI-visible state for one gesture origin.
  - `cancelAnimation` Stop an in-flight animation before sampling the next origin.
  - `withSpring` Start a native spring constrained to the target side.
  - `withDecay` Start a native decay in layout units per second.
  - `isWorkletFunction` Fail fast when the host skipped Worklets compilation.

- **Example**

  ```ts
  import type { NativeAnimationRuntime } from 'one-touch/react-native-reanimated'

  type Cancel = NativeAnimationRuntime['cancelAnimation']
  ```

- **See also**

  [NativeSharedValue](./react-native-reanimated.md#native-shared-value) · [Package guide](../packages/react-native-reanimated.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/react-native-reanimated/src/types.ts)
