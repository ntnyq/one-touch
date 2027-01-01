---
outline: 2
pageClass: api-detail
---

# Two-finger gestures & transforms {#overview}

## createPinch() {#create-pinch}

Recognize pinch with independent lifecycle callbacks.

- **Import** `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  function createPinch(
    options?: BuiltinOptions['pinch'],
  ): ReturnType<typeof import('one-touch/recognizers').createPinch>
  ```

- **Parameters**

  | Option      | Default    | Meaning                               |
  | ----------- | ---------- | ------------------------------------- |
  | `minScale`  | `0`        | Minimum output scale                  |
  | `maxScale`  | `Infinity` | Maximum output scale                  |
  | `threshold` | `0.02`     | Minimum change from the initial scale |

- **Returns**

  The `pinch` recognizer plugin for [createManager()](./manager.md#create-manager).

- **Events**

  `pinchStart`, `pinch`, `pinchEnd`, `pinchCancel`

- **Example**

  ```ts
  import { createPinch } from 'one-touch/recognizers'
  const plugin = createPinch()
  ```

- **See also**

  [BuiltinOptions](./plugin-options.md#builtin-options) · [Package guide](../packages/recognizers.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/transform/pinch.ts)

## createRotate() {#create-rotate}

Recognize rotate with independent lifecycle callbacks.

- **Import** `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  function createRotate(
    options?: BuiltinOptions['rotate'],
  ): ReturnType<typeof import('one-touch/recognizers').createRotate>
  ```

- **Parameters**

  | Option      | Default | Meaning                     |
  | ----------- | ------- | --------------------------- |
  | `threshold` | `3`     | Minimum rotation in degrees |

- **Returns**

  The `rotate` recognizer plugin for [createManager()](./manager.md#create-manager).

- **Events**

  `rotateStart`, `rotate`, `rotateEnd`, `rotateCancel`

- **Example**

  ```ts
  import { createRotate } from 'one-touch/recognizers'
  const plugin = createRotate()
  ```

- **See also**

  [BuiltinOptions](./plugin-options.md#builtin-options) · [Package guide](../packages/recognizers.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/transform/rotate.ts)

## createTransform() {#create-transform}

Recognize transform with independent lifecycle callbacks.

- **Import** `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  function createTransform(
    options?: BuiltinOptions['transform'],
  ): ReturnType<typeof import('one-touch/recognizers').createTransform>
  ```

- **Parameters**

  | Option                 | Default | Meaning                                            |
  | ---------------------- | ------- | -------------------------------------------------- |
  | `minPointers`          | `1`     | Minimum simultaneous contacts                      |
  | `maxPointers`          | `2`     | Maximum simultaneous contacts                      |
  | `shouldPreserveMotion` | `true`  | Preserve accumulated motion across contact changes |

- **Returns**

  The `transform` recognizer plugin for [createManager()](./manager.md#create-manager).

- **Events**

  `transformStart`, `transform`, `transformEnd`, `transformCancel`

- **Example**

  ```ts
  import { createTransform } from 'one-touch/recognizers'
  const plugin = createTransform()
  ```

- **See also**

  [BuiltinOptions](./plugin-options.md#builtin-options) · [Package guide](../packages/recognizers.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/transform/transform.ts)

## createTwoFingerPan() {#create-two-finger-pan}

Recognize twoFingerPan with independent lifecycle callbacks.

- **Import** `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  function createTwoFingerPan(
    options?: BuiltinOptions['twoFingerPan'],
  ): ReturnType<typeof import('one-touch/recognizers').createTwoFingerPan>
  ```

- **Parameters**

  | Option      | Default | Meaning                     |
  | ----------- | ------- | --------------------------- |
  | `threshold` | `8`     | Minimum activation distance |

- **Returns**

  The `twoFingerPan` recognizer plugin for [createManager()](./manager.md#create-manager).

- **Events**

  `twoFingerPanStart`, `twoFingerPan`, `twoFingerPanEnd`, `twoFingerPanCancel`

- **Example**

  ```ts
  import { createTwoFingerPan } from 'one-touch/recognizers'
  const plugin = createTwoFingerPan()
  ```

- **See also**

  [BuiltinOptions](./plugin-options.md#builtin-options) · [Package guide](../packages/recognizers.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/movement/twoFingerPan.ts)

## createTwoFingerTap() {#create-two-finger-tap}

Match two contacts that overlap and stay close to their origins.

- **Import** `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  function createTwoFingerTap(
    options?: AdvancedOptions['twoFingerTap'],
  ): ReturnType<typeof import('one-touch/recognizers').createTwoFingerTap>
  ```

- **Parameters**

  | Option               | Default    | Meaning                                          |
  | -------------------- | ---------- | ------------------------------------------------ |
  | `maxPressInterval`   | `Infinity` | Maximum gap between first and last press in ms   |
  | `maxReleaseInterval` | `Infinity` | Maximum gap between first and last release in ms |
  | `minDuration`        | `0`        | Minimum press duration in ms                     |
  | `maxDuration`        | `250`      | Maximum press duration in ms                     |
  | `tolerance`          | `10`       | Maximum displacement from the origin             |

- **Returns**

  The `twoFingerTap` recognizer plugin for [createManager()](./manager.md#create-manager).

- **Events**

  `twoFingerTap`

- **Example**

  ```ts
  import { createTwoFingerTap } from 'one-touch/recognizers'
  const plugin = createTwoFingerTap({ tolerance: 6 })
  ```

- **See also**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [Package guide](../packages/recognizers.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/multiple.ts)
