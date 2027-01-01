---
outline: 2
pageClass: api-detail
---

# WeChat replay {#overview}

## ReplayOptions {#replay-options}

Replay is synchronous. The frame interval controls only release sampling.

- **Import** `@one-touch/wechat`

- **Type**

  ```ts
  type ReplayOptions = {
    gesture?: Motion
    includeAnimation?: boolean
    includeDecisions?: boolean
    frameInterval?: number
  }
  ```

- **Example**

  ```ts
  import type { ReplayOptions } from '@one-touch/wechat'

  const playback: ReplayOptions = { includeAnimation: true, frameInterval: 16 }
  ```

- **See also**

  [Package guide](../packages/wechat.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/replay/replay.ts)

## ReplaySample {#replay-sample}

One input or synthetic animation frame. All coordinates are client pixels.

- **Import** `@one-touch/wechat`

- **Type**

  ```ts
  type ReplaySample = {
    timeStamp: number
    type: string
    view?: TransformState | undefined
    decision?: GestureDecision | undefined
    swipe?: Swipe | undefined
    handoff?: HandoffDetail | undefined
    axis?: string | undefined
    consumed?: {
      x: number
      y: number
    }
    remaining?: {
      x: number
      y: number
    }
    cancelled?: boolean | undefined
  }
  ```

- **Example**

  ```ts
  import type { ReplaySample } from '@one-touch/wechat'

  const readView = (sample: ReplaySample) => sample.view
  ```

- **See also**

  [TransformState](./wechat-motion.md#transform-state) · [GestureDecision](./wechat-motion.md#gesture-decision) · [HandoffDetail](./wechat-motion.md#handoff-detail) · [Package guide](../packages/wechat.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/replay/replay.ts)

## ReplaySource {#replay-source}

Accept native input or a version-one recording produced by the devtools recorder.

Gesture replay preserves `isHandoff` so transferred contacts cannot trigger taps or holds. With contacts still down, the clock stops at the last frame. After release, pending confirmations can finish.

- **Import** `@one-touch/wechat`

- **Type**

  ```ts
  type ReplaySource =
    | readonly Touch[]
    | {
        readonly version: number
        readonly frames: readonly Omit<GestureInput, 'rawEvent'>[]
      }
  ```

- **Example**

  ```ts
  import type { ReplaySource } from '@one-touch/wechat'

  const empty: ReplaySource = []
  ```

- **See also**

  [GestureInput](./core.md#gesture-input) · [Package guide](../packages/wechat.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/replay/frames.ts)

## ScenarioStep {#scenario-step}

Each touch recording starts at the current virtual time. Wait explicitly to advance animations.

- **Import** `@one-touch/wechat`

- **Type**

  ```ts
  type ScenarioStep =
    | {
        type: typeof SCENARIO_STEP.touch
        frames: ReplaySource
      }
    | {
        type: typeof SCENARIO_STEP.wait
        duration: number
      }
    | {
        type: typeof SCENARIO_STEP.resize
        width: number
        height: number
        left?: number
        top?: number
      }
    | {
        type: typeof SCENARIO_STEP.hide | typeof SCENARIO_STEP.show
      }
    | ({
        type: typeof SCENARIO_STEP.command
        target?: string
      } & Command)
  ```

- **Example**

  ```ts
  import type { ScenarioStep } from '@one-touch/wechat'

  const pause: ScenarioStep = { type: 'wait', duration: 200 }
  ```

- **See also**

  [ReplaySource](./wechat-replay.md#replay-source) · [Package guide](../packages/wechat.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/replay/scenarioTarget.ts)
