---
outline: 2
pageClass: api-detail
---

# Tap & press {#overview}

## createTap() {#create-tap}

Create a recognizer for immediate taps, single taps and double taps.

- **Import** `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  type TapPlugin = ReturnType<typeof import('one-touch/recognizers').createTap>

  function createTap(options?: GestureOptionsMap['tap']): TapPlugin
  ```

- **Parameters**

  | Option               | Default | Meaning                                            |
  | -------------------- | ------- | -------------------------------------------------- |
  | `minDuration`        | `0`     | Minimum press duration in milliseconds             |
  | `maxDuration`        | `250`   | Maximum press duration in milliseconds             |
  | `tolerance`          | `10`    | Maximum displacement from the start in input units |
  | `doubleTap.interval` | `300`   | Maximum gap between releases in milliseconds       |
  | `doubleTap.distance` | `24`    | Maximum distance between releases in input units   |

- **Returns**

  A recognizer named `tap` for the `plugins` array of `createManager`.

- **Details**

  With an explicit `createTap()` registration, set matching limits in `options.tap.doubleTap`. Built-in presets keep the top-level `doubleTap` shortcut. Both accept `updateOptions({ tap: { doubleTap: { distance: 16 } } })` to change the distance while preserving the interval.

  Each qualifying release emits `tap` immediately. Listen to `singleTap` to wait for the pairing interval. A second tap within both limits emits `doubleTap` and cancels the pending single tap. If it lands too far away, the first single tap fires immediately and the second starts a new interval.

  Moving beyond the tolerance disqualifies the tap even if the contact returns. An active pan or a recognized long press also suppresses the tap.

- **Example**

  ```ts
  import { createManager } from 'one-touch/manager'
  import { createTap } from 'one-touch/recognizers'

  const manager = createManager({
    plugins: [createTap({ doubleTap: { interval: 250 } })],
  })
  manager.subscribe('singleTap', frame => console.log('select', frame.center))
  manager.subscribe('doubleTap', frame => console.log('zoom', frame.center))
  ```

- **See also**

  [createManager()](./manager.md#create-manager) · [GestureFrame](./core.md#gesture-frame) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/press/tap.ts)

## createMultiTap() {#create-multi-tap}

Count non-overlapping runs of nearby taps. Install longPress first when using both recognizers so an accepted hold clears the current run.

- **Import** `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  function createMultiTap(
    options?: AdvancedOptions['multiTap'],
  ): ReturnType<typeof import('one-touch/recognizers').createMultiTap>
  ```

- **Parameters**

  | Option        | Default | Meaning                              |
  | ------------- | ------- | ------------------------------------ |
  | `minDuration` | `0`     | Minimum press duration in ms         |
  | `maxDuration` | `250`   | Maximum press duration in ms         |
  | `tolerance`   | `10`    | Maximum displacement from the origin |
  | `interval`    | `300`   | Maximum gap between taps in ms       |
  | `distance`    | `24`    | Maximum distance between taps        |
  | `count`       | `3`     | Consecutive tap count                |

- **Returns**

  The `multiTap` recognizer plugin for [createManager()](./manager.md#create-manager).

- **Events**

  `multiTap`

- **Example**

  ```ts
  import { createMultiTap } from 'one-touch/recognizers'
  const plugin = createMultiTap({ count: 3 })
  ```

- **See also**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [Package guide](../packages/recognizers.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/press/taps.ts)

## createLongPress() {#create-long-press}

Recognize a stationary hold and suppress the corresponding tap.

- **Import** `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  function createLongPress(
    options?: BuiltinOptions['longPress'],
  ): ReturnType<typeof import('one-touch/recognizers').createLongPress>
  ```

- **Parameters**

  | Option      | Default | Meaning                              |
  | ----------- | ------- | ------------------------------------ |
  | `delay`     | `500`   | Delay before activation in ms        |
  | `tolerance` | `10`    | Maximum displacement from the origin |

- **Returns**

  The `longPress` recognizer plugin for [createManager()](./manager.md#create-manager).

- **Events**

  `longPress`

- **Example**

  ```ts
  import { createLongPress } from 'one-touch/recognizers'
  const hold = createLongPress({ delay: 600 })
  ```

- **See also**

  [BuiltinOptions](./plugin-options.md#builtin-options) · [Package guide](../packages/recognizers.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/press/longPress.ts)

## createPressRepeat() {#create-press-repeat}

Repeat while a single contact stays within tolerance.

- **Import** `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  function createPressRepeat(
    options?: AdvancedOptions['pressRepeat'],
  ): ReturnType<typeof import('one-touch/recognizers').createPressRepeat>
  ```

- **Parameters**

  | Option      | Default | Meaning                              |
  | ----------- | ------- | ------------------------------------ |
  | `delay`     | `500`   | Delay before activation in ms        |
  | `tolerance` | `10`    | Maximum displacement from the origin |
  | `interval`  | `100`   | Repeat period in ms                  |

- **Returns**

  The `pressRepeat` recognizer plugin for [createManager()](./manager.md#create-manager).

- **Events**

  `pressRepeat`

- **Example**

  ```ts
  import { createPressRepeat } from 'one-touch/recognizers'
  const plugin = createPressRepeat({ interval: 80 })
  ```

- **See also**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [Package guide](../packages/recognizers.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/press/holds.ts)

## createForcePress() {#create-force-press}

Emit once when a live contact reports sufficient pressure.

- **Import** `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  function createForcePress(
    options?: AdvancedOptions['forcePress'],
  ): ReturnType<typeof import('one-touch/recognizers').createForcePress>
  ```

- **Parameters**

  | Option     | Default | Meaning                               |
  | ---------- | ------- | ------------------------------------- |
  | `pressure` | `0.75`  | Minimum normalized pressure in (0, 1] |

- **Returns**

  The `forcePress` recognizer plugin for [createManager()](./manager.md#create-manager).

- **Events**

  `forcePress`

- **Example**

  ```ts
  import { createForcePress } from 'one-touch/recognizers'
  const press = createForcePress({ pressure: 0.8 })
  ```

- **See also**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [Package guide](../packages/recognizers.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/activation.ts)

## createLongPressPan() {#create-long-press-pan}

Begin dragging when the hold timer fires.

- **Import** `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  function createLongPressPan(
    options?: AdvancedOptions['longPressPan'],
  ): ReturnType<typeof import('one-touch/recognizers').createLongPressPan>
  ```

- **Parameters**

  | Option      | Default | Meaning                              |
  | ----------- | ------- | ------------------------------------ |
  | `delay`     | `500`   | Delay before activation in ms        |
  | `tolerance` | `10`    | Maximum displacement from the origin |

- **Returns**

  The `longPressPan` recognizer plugin for [createManager()](./manager.md#create-manager).

- **Events**

  `longPressPanStart`, `longPressPan`, `longPressPanEnd`, `longPressPanCancel`

- **Example**

  ```ts
  import { createLongPressPan } from 'one-touch/recognizers'
  const plugin = createLongPressPan({ delay: 350 })
  ```

- **See also**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [Package guide](../packages/recognizers.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/press/holds.ts)

## createDoubleTapPan() {#create-double-tap-pan}

Drag on the second contact after a short tap.

- **Import** `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  function createDoubleTapPan(
    options?: AdvancedOptions['doubleTapPan'],
  ): ReturnType<typeof import('one-touch/recognizers').createDoubleTapPan>
  ```

- **Parameters**

  | Option        | Default | Meaning                              |
  | ------------- | ------- | ------------------------------------ |
  | `minDuration` | `0`     | Minimum press duration in ms         |
  | `maxDuration` | `250`   | Maximum press duration in ms         |
  | `tolerance`   | `10`    | Maximum displacement from the origin |
  | `interval`    | `300`   | Maximum gap between taps in ms       |
  | `distance`    | `24`    | Maximum distance between taps        |
  | `threshold`   | `8`     | Minimum activation distance          |

- **Returns**

  The `doubleTapPan` recognizer plugin for [createManager()](./manager.md#create-manager).

- **Events**

  `doubleTapPanStart`, `doubleTapPan`, `doubleTapPanEnd`, `doubleTapPanCancel`

- **Example**

  ```ts
  import { createDoubleTapPan } from 'one-touch/recognizers'
  const plugin = createDoubleTapPan({ threshold: 5 })
  ```

- **See also**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [Package guide](../packages/recognizers.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/press/taps.ts)

## createLongPressZoom() {#create-long-press-zoom}

Zoom around a stationary hold by dragging vertically.

- **Import** `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  function createLongPressZoom(
    options?: AdvancedOptions['longPressZoom'],
  ): ReturnType<typeof import('one-touch/recognizers').createLongPressZoom>
  ```

- **Parameters**

  | Option                | Default | Meaning                              |
  | --------------------- | ------- | ------------------------------------ |
  | `delay`               | `500`   | Delay before activation in ms        |
  | `tolerance`           | `10`    | Maximum displacement from the origin |
  | `distancePerDoubling` | `100`   | Upward travel per doubling of scale  |

- **Returns**

  The `longPressZoom` recognizer plugin for [createManager()](./manager.md#create-manager).

- **Events**

  `longPressZoomStart`, `longPressZoom`, `longPressZoomEnd`, `longPressZoomCancel`

- **Example**

  ```ts
  import { createLongPressZoom } from 'one-touch/recognizers'
  const zoom = createLongPressZoom({ delay: 400, distancePerDoubling: 80 })
  ```

- **See also**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [Package guide](../packages/recognizers.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/transform/zoom.ts)
