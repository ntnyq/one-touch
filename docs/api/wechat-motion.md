---
outline: 2
pageClass: api-detail
---

# WeChat motion {#overview}

## TransformState {#transform-state}

Translation in pixels, magnification and angle in degrees.

- **Import** `@one-touch/wechat`

- **Type**

  ```ts
  type TransformState = {
    x: number
    y: number
    scale: number
    rotation: number
  }
  ```

- **Example**

  ```ts
  import type { TransformState } from '@one-touch/wechat'

  const identity: TransformState = { x: 0, y: 0, scale: 1, rotation: 0 }
  ```

- **See also**

  [Package guide](../packages/wechat.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/types.ts)

## TransformOptions {#transform-options}

Declarative motion properties, excluding internal render state.

- **Import** `@one-touch/wechat`

- **Type**

  ```ts
  type TransformOptions = Omit<
    Surface['data'],
    | 'viewport'
    | 'slotStyle'
    | 'visible'
    | 'revision'
    | 'view'
    | 'preview'
    | 'useJs'
    | 'paused'
    | 'dragOnly'
  > & {
    moveInterval?: number
  }
  ```

- **Example**

  ```ts
  import type { TransformOptions } from '@one-touch/wechat'

  type Interval = TransformOptions['moveInterval']
  ```

- **See also**

  [Package guide](../packages/wechat.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/types.ts)

## InertiaOptions {#inertia-options}

Release speed cap in px/ms, sampling window in ms and per-ms velocity retention.

- **Import** `@one-touch/wechat`

- **Type**

  ```ts
  type InertiaOptions = {
    maxVelocity?: number
    velocityWindow?: number
    deceleration?: number
  }
  ```

- **Example**

  ```ts
  import type { InertiaOptions } from '@one-touch/wechat'

  type SpeedLimit = InertiaOptions['maxVelocity']
  ```

- **See also**

  [Package guide](../packages/wechat.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/types.ts)

## SpringOptions {#spring-options}

Physical spring parameters in seconds-based units with a duration cap in ms.

- **Import** `@one-touch/wechat`

- **Type**

  ```ts
  type SpringOptions = {
    stiffness?: number
    damping?: number
    mass?: number
    duration?: number
  }
  ```

- **Example**

  ```ts
  import type { SpringOptions } from '@one-touch/wechat'

  type TimeLimit = SpringOptions['duration']
  ```

- **See also**

  [Package guide](../packages/wechat.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/types.ts)

## GestureDecision {#gesture-decision}

Activation outcome shared by replay and both native input paths.

- **Import** `@one-touch/wechat`

- **Type**

  ```ts
  type GestureDecision = {
    type: (typeof DECISION_TYPE)[keyof typeof DECISION_TYPE]
    reason: string
  }
  ```

- **Example**

  ```ts
  import type { GestureDecision } from '@one-touch/wechat'

  const explain = (decision: GestureDecision) => decision.reason
  ```

- **See also**

  [Package guide](../packages/wechat.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/types.ts)

## HandoffDetail {#handoff-detail}

Unconsumed finger displacement in client pixels, forwarded once per input frame.

- **Import** `@one-touch/wechat`

- **Type**

  ```ts
  type HandoffDetail = {
    axis: (typeof SCROLL_AXIS)[keyof typeof SCROLL_AXIS]
    delta: number
    velocity?: number
    phase?: (typeof HANDOFF_PHASE)[keyof typeof HANDOFF_PHASE]
    timeStamp?: number
    reason: (typeof HANDOFF_REASON)[keyof typeof HANDOFF_REASON]
  }
  ```

- **Example**

  ```ts
  import type { HandoffDetail } from '@one-touch/wechat'

  const remainder = (handoff: HandoffDetail) => handoff.delta
  ```

- **See also**

  [Package guide](../packages/wechat.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/types.ts)
