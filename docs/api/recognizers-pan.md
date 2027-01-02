---
outline: 2
pageClass: api-detail
---

# Pan & swipe {#overview}

## createPan() {#create-pan}

Track dragging until release or interruption.

- **Import** `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  function createPan(
    options?: BuiltinOptions['pan'],
  ): ReturnType<typeof import('one-touch/recognizers').createPan>
  ```

- **Parameters**

  | Option                  | Default | Meaning                                                     |
  | ----------------------- | ------- | ----------------------------------------------------------- |
  | `axisAngle`             | `45`    | Maximum initial deviation from the dominant axis in degrees |
  | `activationDelay`       | `0`     | Earliest activation time in ms                              |
  | `maxPointers`           | `1`     | Maximum simultaneous contacts                               |
  | `resumeAfterMultiTouch` | `false` | Allow the remaining finger to start a new drag segment      |
  | `filterTaps`            | `false` | Require travel beyond the tap tolerance                     |
  | `velocityWindow`        | `60`    | Release smoothing window in ms, zero disables smoothing     |
  | `axis`                  | `auto`  | Required axis                                               |
  | `axisThreshold`         | `0`     | Axis decision distance, zero uses the activation distance   |
  | `shouldLockAxis`        | `false` | Lock the first dominant axis                                |
  | `threshold`             | `8`     | Minimum activation distance                                 |

  `resumeAfterMultiTouch` defaults to `false`. Enable it to start a new drag segment when one finger remains after multi-touch interrupted the drag. Displacement, velocity, axis and activation delay restart at the surviving position. The next qualifying move emits `panStart` followed by `pan`. If `maxPointers` allows the original primary finger to keep dragging, its baseline stays unchanged. A normal lift needs only the pan option. To resume after an interruption, also set `pointerCancel: 'contact'` on the manager. Pan duration measures the segment while `onInput` keeps the full session duration. No new press is synthesized, so tap, hold and swipe recognition stay interrupted. Existing competition rules still apply.

- **Returns**

  The `pan` recognizer plugin for [createManager()](./manager.md#create-manager).

- **Events**

  `panStart`, `pan`, `panEnd`, `panCancel`

- **Example**

  ```ts
  import { createPan } from 'one-touch/recognizers'
  const drag = createPan({ threshold: 4, axis: 'x', shouldLockAxis: true })
  ```

- **See also**

  [BuiltinOptions](./plugin-options.md#builtin-options) · [Package guide](../packages/recognizers.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/movement/pan.ts)

## createSwipe() {#create-swipe}

Check displacement and average speed on release.

- **Import** `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  function createSwipe(
    options?: BuiltinOptions['swipe'],
  ): ReturnType<typeof import('one-touch/recognizers').createSwipe>
  ```

- **Parameters**

  | Option         | Default   | Meaning                                             |
  | -------------- | --------- | --------------------------------------------------- |
  | `velocityMode` | `average` | Use average or release speed                        |
  | `minDuration`  | `0`       | Minimum press duration in ms                        |
  | `axis`         | `auto`    | Required axis                                       |
  | `maxAngle`     | `45`      | Maximum deviation from the dominant axis in degrees |
  | `distance`     | `30`      | Minimum swipe distance                              |
  | `velocity`     | `0.3`     | Minimum speed in input units per ms                 |
  | `maxDuration`  | `500`     | Maximum press duration in ms                        |
  | `direction`    | `Any`     | Required swipe direction                            |

- **Returns**

  The `swipe` recognizer plugin for [createManager()](./manager.md#create-manager).

- **Events**

  `swipe`

- **Example**

  ```ts
  import { createSwipe } from 'one-touch/recognizers'
  const flick = createSwipe({ distance: 40 })
  ```

- **See also**

  [BuiltinOptions](./plugin-options.md#builtin-options) · [Package guide](../packages/recognizers.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/movement/swipe.ts)

## createFlick() {#create-flick}

Recognize a release from filtered velocity, including short strokes.

- **Import** `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  function createFlick(
    options?: AdvancedOptions['flick'],
  ): ReturnType<typeof import('one-touch/recognizers').createFlick>
  ```

- **Parameters**

  | Option     | Default | Meaning                             |
  | ---------- | ------- | ----------------------------------- |
  | `velocity` | `0.5`   | Minimum speed in input units per ms |

- **Returns**

  The `flick` recognizer plugin for [createManager()](./manager.md#create-manager).

- **Events**

  `flick`

- **Example**

  ```ts
  import { createFlick } from 'one-touch/recognizers'
  const flick = createFlick({ velocity: 0.6 })
  ```

- **See also**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [Package guide](../packages/recognizers.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/activation.ts)

## createPanHold() {#create-pan-hold}

Emit once after a drag remains inside the stationary radius.

- **Import** `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  function createPanHold(
    options?: AdvancedOptions['panHold'],
  ): ReturnType<typeof import('one-touch/recognizers').createPanHold>
  ```

- **Parameters**

  | Option      | Default | Meaning                          |
  | ----------- | ------- | -------------------------------- |
  | `threshold` | `8`     | Minimum activation distance      |
  | `tolerance` | `4`     | Stationary radius after dragging |
  | `delay`     | `500`   | Delay before activation in ms    |

- **Returns**

  The `panHold` recognizer plugin for [createManager()](./manager.md#create-manager).

- **Events**

  `panHold`

- **Example**

  ```ts
  import { createPanHold } from 'one-touch/recognizers'
  const hold = createPanHold({ delay: 400 })
  ```

- **See also**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [Package guide](../packages/recognizers.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/activation.ts)

## createEdgePan() {#create-edge-pan}

Start a drag inside a boundary strip and track it until release.

- **Import** `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  function createEdgePan(
    options?: AdvancedOptions['edgePan'],
  ): ReturnType<typeof import('one-touch/recognizers').createEdgePan>
  ```

- **Parameters**

  | Option      | Default | Meaning                       |
  | ----------- | ------- | ----------------------------- |
  | `edge`      | `left`  | Starting edge                 |
  | `boundary`  | `0`     | Edge coordinate               |
  | `inset`     | `24`    | Width of the activation strip |
  | `threshold` | `8`     | Minimum activation distance   |

- **Returns**

  The `edgePan` recognizer plugin for [createManager()](./manager.md#create-manager).

- **Events**

  `edgePanStart`, `edgePan`, `edgePanEnd`, `edgePanCancel`

- **Example**

  ```ts
  import { createEdgePan } from 'one-touch/recognizers'
  const pan = createEdgePan({ edge: 'bottom', boundary: 640 })
  ```

- **See also**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [Package guide](../packages/recognizers.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/movement/edgeSwipe.ts)

## createEdgeSwipe() {#create-edge-swipe}

Recognize an inward swipe starting near a boundary.

- **Import** `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  function createEdgeSwipe(
    options?: AdvancedOptions['edgeSwipe'],
  ): ReturnType<typeof import('one-touch/recognizers').createEdgeSwipe>
  ```

- **Parameters**

  | Option        | Default | Meaning                             |
  | ------------- | ------- | ----------------------------------- |
  | `distance`    | `30`    | Minimum swipe distance              |
  | `velocity`    | `0.3`   | Minimum speed in input units per ms |
  | `maxDuration` | `500`   | Maximum press duration in ms        |
  | `edge`        | `left`  | Starting edge                       |
  | `boundary`    | `0`     | Edge coordinate                     |
  | `inset`       | `24`    | Width of the activation strip       |

- **Returns**

  The `edgeSwipe` recognizer plugin for [createManager()](./manager.md#create-manager).

- **Events**

  `edgeSwipe`

- **Example**

  ```ts
  import { createEdgeSwipe } from 'one-touch/recognizers'
  const plugin = createEdgeSwipe({ edge: 'right', boundary: 360 })
  ```

- **See also**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [Package guide](../packages/recognizers.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/movement/edgeSwipe.ts)
