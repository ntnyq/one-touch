---
outline: 2
pageClass: api-detail
---

# Recognizer options {#overview}

## BuiltinOptions {#builtin-options}

Default preset thresholds, independent of third-party declarations.

- **Import** `one-touch/plugin`, `@one-touch/plugin`

- **Type**

  ```ts
  interface BuiltinOptions {
    tap: {
      minDuration?: number
      maxDuration?: number
      tolerance?: number
    }
    doubleTap: {
      interval?: number
      distance?: number
    }
    longPress: {
      delay?: number
      tolerance?: number
    }
    pan: {
      threshold?: number | readonly [number, number]
      axisAngle?: number
      activationDelay?: number
      maxPointers?: number
      resumeAfterMultiTouch?: boolean
      filterTaps?: boolean
      velocityWindow?: number
      axis?: 'auto' | 'x' | 'y'
      axisThreshold?: number
      shouldLockAxis?: boolean
    }
    swipe: {
      velocityMode?: (typeof VELOCITY_MODE)[keyof typeof VELOCITY_MODE]
      distance?: number
      velocity?: number
      maxDuration?: number
      minDuration?: number
      axis?: 'auto' | 'x' | 'y'
      direction?: Exclude<
        (typeof DIRECTION)[keyof typeof DIRECTION],
        typeof DIRECTION.none
      >
      maxAngle?: number
    }
    pinch: {
      threshold?: number
      minScale?: number
      maxScale?: number
    }
    rotate: {
      threshold?: number
    }
    twoFingerPan: {
      threshold?: number
    }
    transform: {
      minPointers?: 1 | 2
      maxPointers?: 1 | 2
      shouldPreserveMotion?: boolean
    }
  }
  ```

- **Members**

  - `tap` Maximum tap duration and offset. Defaults to 250 ms and 10 units.
  - `doubleTap` Maximum gap and distance between releases. Defaults to 300 ms and 24 units.
  - `longPress` Hold delay and movement tolerance. Defaults to 500 ms and 10 units.
  - `pan` Minimum movement to start a pan. Defaults to 8 units.
  - `swipe` Minimum distance, minimum speed and maximum duration. Defaults to 30 units, 0.3 units/ms and 500 ms.
  - `pinch` Scale change needed to start pinching (0.02). Optional positive limits bound pinch output around 1.
  - `rotate` Minimum absolute rotation in degrees. Defaults to 3.
  - `twoFingerPan` Minimum center displacement in input units. Defaults to 8.
  - `transform` Track one to two contacts by default. Preserve accumulated motion across eligible contact changes by default.

- **Example**

  ```ts
  import type { BuiltinOptions } from 'one-touch/plugin'

  const options: BuiltinOptions['pan'] = { threshold: 6 }
  ```

- **See also**

  [VELOCITY_MODE](./plugin-options.md#velocity-mode) · [DIRECTION](./plugin-options.md#direction) · [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/options.ts)

## AdvancedOptions {#advanced-options}

Settings for explicitly registered recognizers.

- **Import** `one-touch/plugin`, `@one-touch/plugin`

- **Type**

  ```ts
  interface AdvancedOptions {
    circle?: {
      minRadius?: number
      maxGap?: number
      maxDeviation?: number
    }
    pathGesture?: {
      template: readonly Point[]
      minLength?: number
      maxError?: number
    }
    longPressZoom?: BuiltinOptions['longPress'] & {
      distancePerDoubling?: number
    }
    multiFingerTransform?: {
      pointers?: number
      maxPressInterval?: number
    }
    flick?: Pick<BuiltinOptions['swipe'], 'velocity'>
    edgePan?: Pick<AdvancedOptions['edgeSwipe'], 'edge' | 'boundary' | 'inset'>
      & BuiltinOptions['twoFingerPan']
    panHold?: BuiltinOptions['longPress'] & BuiltinOptions['twoFingerPan']
    multiFingerMultiTap?: AdvancedOptions['multiTap']
      & NonNullable<AdvancedOptions['multiFingerTap']>
    forcePress?: {
      pressure?: number
    }
    multiTap: BuiltinOptions['tap']
      & BuiltinOptions['doubleTap'] & {
        count?: number
      }
    twoFingerTap: BuiltinOptions['tap'] & GroupTiming
    multiFingerLongPress?: BuiltinOptions['longPress']
      & Pick<
        AdvancedOptions['multiFingerSwipe'],
        'pointers' | 'maxPressInterval'
      >
    multiFingerTap?: BuiltinOptions['tap']
      & GroupTiming
      & Pick<
        AdvancedOptions['multiFingerSwipe'],
        'pointers' | 'maxPressInterval'
      >
    multiFingerPan?: BuiltinOptions['twoFingerPan']
      & Pick<
        AdvancedOptions['multiFingerSwipe'],
        'pointers' | 'maxPressInterval'
      >
    multiFingerSwipe: Pick<
      BuiltinOptions['swipe'],
      'distance' | 'velocity' | 'maxDuration'
    >
      & GroupTiming & {
        pointers?: number
      }
    edgeSwipe: Pick<
      BuiltinOptions['swipe'],
      'distance' | 'velocity' | 'maxDuration'
    > & {
      edge?: Edge
      boundary?: number
      inset?: number
    }
    pressRepeat: BuiltinOptions['longPress'] & {
      interval?: number
    }
    longPressPan: BuiltinOptions['longPress']
    doubleTapPan: BuiltinOptions['tap']
      & BuiltinOptions['doubleTap']
      & Pick<BuiltinOptions['pan'], 'threshold'>
  }
  ```

- **Members**

  - `circle` Single closed turn in either direction.
  - `pathGesture` Match a directed single stroke.
  - `longPressZoom` Single-contact zoom after a stationary hold.
  - `multiFingerTransform` Transform a fixed group from full overlap until the first lift.
  - `flick` Minimum release speed in input units per millisecond.
  - `edgePan` Inward drag from a boundary strip.
  - `panHold` Stationary interval after a single-contact drag.
  - `multiFingerMultiTap` Consecutive overlapping taps matched by group center.
  - `forcePress` Single-contact pressure activation.
  - `multiTap` Consecutive taps and matching limits.
  - `twoFingerTap` Maximum duration and individual movement.
  - `multiFingerLongPress` Hold delay from full overlap and tolerance from each contact's origin. Defaults to two contacts, 500 ms and 10 input units.
  - `multiFingerTap` Exact contact count and per-contact tap limits.
  - `multiFingerPan` Exact contact count and minimum centroid displacement.
  - `multiFingerSwipe` Finger count and minimum motion per finger.
  - `edgeSwipe` Starting edge, boundary coordinate and inward swipe limits.
  - `pressRepeat` Initial delay, movement tolerance and repeat period in milliseconds.
  - `longPressPan` Hold delay and pre-activation movement tolerance.
  - `doubleTapPan` First tap limits, second contact matching and drag threshold.

- **Example**

  ```ts
  import type { AdvancedOptions } from 'one-touch/plugin'

  const options: AdvancedOptions['multiTap'] = { count: 4 }
  ```

- **See also**

  [Point](./math-geometry.md#point) · [BuiltinOptions](./plugin-options.md#builtin-options) · [Edge](./plugin-options.md#edge) · [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/options.ts)

## Edge {#edge}

Side from which a swipe travels inward.

- **Import** `one-touch/plugin`, `@one-touch/plugin`

- **Type**

  ```ts
  type Edge = (typeof EDGE)[keyof typeof EDGE]
  ```

- **Example**

  ```ts
  import type { Edge } from 'one-touch/plugin'

  const startEdge: Edge = 'left'
  ```

- **See also**

  [EDGE](./plugin-options.md#edge-constant) · [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/types/options.ts)

## AXIS {#axis}

Pan axis selection.

- **Import** `@one-touch/plugin`

- **Type**

  ```ts
  const AXIS: {
    readonly auto: 'auto'
    readonly x: 'x'
    readonly y: 'y'
  }
  ```

- **Example**

  ```ts
  import { AXIS } from '@one-touch/plugin'

  console.log(AXIS.x)
  ```

- **See also**

  [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/constants.ts)

## VELOCITY_MODE {#velocity-mode}

Velocity estimate used to qualify a swipe.

- **Import** `@one-touch/plugin`

- **Type**

  ```ts
  const VELOCITY_MODE: {
    readonly average: 'average'
    readonly release: 'release'
  }
  ```

- **Example**

  ```ts
  import { VELOCITY_MODE } from '@one-touch/plugin'

  console.log(VELOCITY_MODE.release)
  ```

- **See also**

  [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/constants.ts)

## DIRECTION {#direction}

Motion direction in screen coordinates.

- **Import** `@one-touch/plugin`

- **Type**

  ```ts
  const DIRECTION: {
    readonly none: 'none'
    readonly left: 'left'
    readonly right: 'right'
    readonly up: 'up'
    readonly down: 'down'
  }
  ```

- **Example**

  ```ts
  import { DIRECTION } from '@one-touch/plugin'

  console.log(DIRECTION.right)
  ```

- **See also**

  [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/constants.ts)

## EDGE {#edge-constant}

Edges in application coordinates.

- **Import** `@one-touch/plugin`

- **Type**

  ```ts
  const EDGE: {
    readonly left: 'left'
    readonly right: 'right'
    readonly top: 'top'
    readonly bottom: 'bottom'
  }
  ```

- **Example**

  ```ts
  import { EDGE } from '@one-touch/plugin'

  console.log(EDGE.left)
  ```

- **See also**

  [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/constants.ts)

## POINTER_COUNT {#pointer-count}

Contact counts supported by built-in transform tracking.

- **Import** `@one-touch/plugin`

- **Type**

  ```ts
  const POINTER_COUNT: {
    readonly single: 1
    readonly pair: 2
  }
  ```

- **Example**

  ```ts
  import { POINTER_COUNT } from '@one-touch/plugin'

  console.log(POINTER_COUNT.pair)
  ```

- **See also**

  [Package guide](../packages/plugin.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/plugin/src/constants.ts)
