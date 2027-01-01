---
outline: 2
pageClass: api-detail
---

# Multi-touch gestures {#overview}

## createMultiTouch() {#create-multi-touch}

Observe crossings of the two-contact threshold even without motion.

- **Import** `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  function createMultiTouch(): ReturnType<
    typeof import('one-touch/recognizers').createMultiTouch
  >
  ```

- **Returns**

  The `multiTouch` recognizer plugin for [createManager()](./manager.md#create-manager).

- **Events**

  `multiTouchStart`, `multiTouchEnd`

- **Example**

  ```ts
  import { createManager } from 'one-touch/manager'
  import { createMultiTouch } from 'one-touch/recognizers'
  createManager({
    plugins: [createMultiTouch()],
    onMultiTouchStart: console.log,
  })
  ```

- **See also**

  [Package guide](../packages/recognizers.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/multiTouch.ts)

## createMultiFingerTap() {#create-multi-finger-tap}

Match a tap by an exact number of overlapping contacts.

- **Import** `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  function createMultiFingerTap(
    options?: AdvancedOptions['multiFingerTap'],
  ): ReturnType<typeof import('one-touch/recognizers').createMultiFingerTap>
  ```

- **Parameters**

  | Option               | Default    | Meaning                                          |
  | -------------------- | ---------- | ------------------------------------------------ |
  | `maxPressInterval`   | `Infinity` | Maximum gap between first and last press in ms   |
  | `maxReleaseInterval` | `Infinity` | Maximum gap between first and last release in ms |
  | `minDuration`        | `0`        | Minimum press duration in ms                     |
  | `maxDuration`        | `250`      | Maximum press duration in ms                     |
  | `tolerance`          | `10`       | Maximum displacement from the origin             |
  | `pointers`           | `2`        | Exact number of overlapping contacts             |

- **Returns**

  The `multiFingerTap` recognizer plugin for [createManager()](./manager.md#create-manager).

- **Events**

  `multiFingerTap`

- **Example**

  ```ts
  import { createMultiFingerTap } from 'one-touch/recognizers'
  const plugin = createMultiFingerTap({ pointers: 3 })
  ```

- **See also**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [Package guide](../packages/recognizers.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/multiple.ts)

## createMultiFingerMultiTap() {#create-multi-finger-multi-tap}

Count consecutive group taps using the final centroid of all participants.

- **Import** `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  function createMultiFingerMultiTap(
    options?: AdvancedOptions['multiFingerMultiTap'],
  ): ReturnType<
    typeof import('one-touch/recognizers').createMultiFingerMultiTap
  >
  ```

- **Parameters**

  | Option               | Default    | Meaning                                          |
  | -------------------- | ---------- | ------------------------------------------------ |
  | `minDuration`        | `0`        | Minimum press duration in ms                     |
  | `maxDuration`        | `250`      | Maximum press duration in ms                     |
  | `tolerance`          | `10`       | Maximum displacement from the origin             |
  | `interval`           | `300`      | Maximum gap between taps in ms                   |
  | `distance`           | `24`       | Maximum distance between taps                    |
  | `count`              | `2`        | Consecutive tap count                            |
  | `pointers`           | `2`        | Exact number of overlapping contacts             |
  | `maxPressInterval`   | `Infinity` | Maximum gap between first and last press in ms   |
  | `maxReleaseInterval` | `Infinity` | Maximum gap between first and last release in ms |

- **Returns**

  The `multiFingerMultiTap` recognizer plugin for [createManager()](./manager.md#create-manager).

- **Events**

  `multiFingerMultiTap`

- **Example**

  ```ts
  import { createMultiFingerMultiTap } from 'one-touch/recognizers'
  const doubleTap = createMultiFingerMultiTap({ pointers: 2, count: 2 })
  ```

- **See also**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [Package guide](../packages/recognizers.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/press/groupTaps.ts)

## createMultiFingerLongPress() {#create-multi-finger-long-press}

Recognize one stationary hold after all required contacts overlap.

- **Import** `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  function createMultiFingerLongPress(
    options?: AdvancedOptions['multiFingerLongPress'],
  ): ReturnType<
    typeof import('one-touch/recognizers').createMultiFingerLongPress
  >
  ```

- **Parameters**

  | Option             | Default    | Meaning                                        |
  | ------------------ | ---------- | ---------------------------------------------- |
  | `maxPressInterval` | `Infinity` | Maximum gap between first and last press in ms |
  | `delay`            | `500`      | Delay before activation in ms                  |
  | `tolerance`        | `10`       | Maximum displacement from the origin           |
  | `pointers`         | `2`        | Exact number of overlapping contacts           |

- **Returns**

  The `multiFingerLongPress` recognizer plugin for [createManager()](./manager.md#create-manager).

- **Events**

  `multiFingerLongPress`

- **Example**

  ```ts
  import { createMultiFingerLongPress } from 'one-touch/recognizers'
  const hold = createMultiFingerLongPress({ pointers: 3, delay: 600 })
  ```

- **See also**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [Package guide](../packages/recognizers.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/multiple.ts)

## createMultiFingerPan() {#create-multi-finger-pan}

Track centroid motion from the moment all required contacts overlap.

- **Import** `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  function createMultiFingerPan(
    options?: AdvancedOptions['multiFingerPan'],
  ): ReturnType<typeof import('one-touch/recognizers').createMultiFingerPan>
  ```

- **Parameters**

  | Option             | Default    | Meaning                                        |
  | ------------------ | ---------- | ---------------------------------------------- |
  | `maxPressInterval` | `Infinity` | Maximum gap between first and last press in ms |
  | `threshold`        | `8`        | Minimum activation distance                    |
  | `pointers`         | `2`        | Exact number of overlapping contacts           |

- **Returns**

  The `multiFingerPan` recognizer plugin for [createManager()](./manager.md#create-manager).

- **Events**

  `multiFingerPanStart`, `multiFingerPan`, `multiFingerPanEnd`, `multiFingerPanCancel`

- **Example**

  ```ts
  import { createMultiFingerPan } from 'one-touch/recognizers'
  const plugin = createMultiFingerPan({ pointers: 3, threshold: 4 })
  ```

- **See also**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [Package guide](../packages/recognizers.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/multiple.ts)

## createMultiFingerSwipe() {#create-multi-finger-swipe}

Require each contact to travel in the direction of the group.

- **Import** `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  function createMultiFingerSwipe(
    options?: AdvancedOptions['multiFingerSwipe'],
  ): ReturnType<typeof import('one-touch/recognizers').createMultiFingerSwipe>
  ```

- **Parameters**

  | Option               | Default    | Meaning                                          |
  | -------------------- | ---------- | ------------------------------------------------ |
  | `maxPressInterval`   | `Infinity` | Maximum gap between first and last press in ms   |
  | `maxReleaseInterval` | `Infinity` | Maximum gap between first and last release in ms |
  | `distance`           | `30`       | Minimum swipe distance                           |
  | `velocity`           | `0.3`      | Minimum speed in input units per ms              |
  | `maxDuration`        | `500`      | Maximum press duration in ms                     |
  | `pointers`           | `2`        | Exact number of overlapping contacts             |

- **Returns**

  The `multiFingerSwipe` recognizer plugin for [createManager()](./manager.md#create-manager).

- **Events**

  `multiFingerSwipe`

- **Example**

  ```ts
  import { createMultiFingerSwipe } from 'one-touch/recognizers'
  const plugin = createMultiFingerSwipe({ pointers: 3 })
  ```

- **See also**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [Package guide](../packages/recognizers.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/multiple.ts)

## createMultiFingerTransform() {#create-multi-finger-transform}

Fit one translation, rotation and uniform scale to all participating contacts.

- **Import** `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  function createMultiFingerTransform(
    options?: AdvancedOptions['multiFingerTransform'],
  ): ReturnType<
    typeof import('one-touch/recognizers').createMultiFingerTransform
  >
  ```

- **Parameters**

  | Option             | Default    | Meaning                                        |
  | ------------------ | ---------- | ---------------------------------------------- |
  | `pointers`         | `3`        | Exact number of overlapping contacts           |
  | `maxPressInterval` | `Infinity` | Maximum gap between first and last press in ms |

- **Returns**

  The `multiFingerTransform` recognizer plugin for [createManager()](./manager.md#create-manager).

- **Events**

  `multiFingerTransformStart`, `multiFingerTransform`, `multiFingerTransformEnd`, `multiFingerTransformCancel`

- **Example**

  ```ts
  import { createMultiFingerTransform } from 'one-touch/recognizers'
  const transform = createMultiFingerTransform({ pointers: 4 })
  ```

- **See also**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [Package guide](../packages/recognizers.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/transform/groupTransform.ts)
