---
outline: 2
pageClass: api-detail
---

# Path recognition {#overview}

## createCircle() {#create-circle}

Recognize one near-circular turn from any starting angle.

- **Import** `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  function createCircle(
    options?: AdvancedOptions['circle'],
  ): ReturnType<typeof import('one-touch/recognizers').createCircle>
  ```

- **Parameters**

  | Option         | Default | Meaning                                     |
  | -------------- | ------- | ------------------------------------------- |
  | `minRadius`    | `12`    | Minimum radius                              |
  | `maxGap`       | `0.5`   | Maximum endpoint gap relative to radius     |
  | `maxDeviation` | `0.18`  | Maximum radial deviation relative to radius |

- **Returns**

  The `circle` recognizer plugin for [createManager()](./manager.md#create-manager).

- **Events**

  `circle`

- **Example**

  ```ts
  import { createCircle } from 'one-touch/recognizers'
  const circle = createCircle({ minRadius: 20 })
  ```

- **See also**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [Package guide](../packages/recognizers.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/movement/path.ts)

## createPathGesture() {#create-path-gesture}

Match one ordered polyline up to translation and uniform scaling.

- **Import** `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  function createPathGesture(
    options: NonNullable<AdvancedOptions['pathGesture']>,
  ): ReturnType<typeof import('one-touch/recognizers').createPathGesture>
  ```

- **Parameters**

  | Option      | Default    | Meaning                                     |
  | ----------- | ---------- | ------------------------------------------- |
  | `template`  | `Required` | Ordered vertices with positive total length |
  | `minLength` | `24`       | Minimum stroke length                       |
  | `maxError`  | `0.06`     | Maximum normalized RMS distance             |

- **Returns**

  The `pathGesture` recognizer plugin for [createManager()](./manager.md#create-manager).

- **Events**

  `pathGesture`

- **Example**

  ```ts
  import { createPathGesture } from 'one-touch/recognizers'
  const right = createPathGesture({
    template: [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ],
  })
  ```

- **See also**

  [AdvancedOptions](./plugin-options.md#advanced-options) · [Package guide](../packages/recognizers.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/gestures/movement/path.ts)
