---
outline: 2
pageClass: api-detail
---

# 微信组件运动 {#overview}

## TransformState {#transform-state}

记录当前平移、缩放和旋转。

- **导入** `@one-touch/wechat`

- **类型**

  ```ts
  type TransformState = {
    x: number
    y: number
    scale: number
    rotation: number
  }
  ```

- **详细信息**

  平移使用像素，`scale` 为倍率，`rotation` 使用度。

- **示例**

  ```ts
  import type { TransformState } from '@one-touch/wechat'

  const identity: TransformState = { x: 0, y: 0, scale: 1, rotation: 0 }
  ```

- **相关链接**

  [包文档](../packages/wechat.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/types.ts)

## TransformOptions {#transform-options}

配置变换组件的声明式运动属性。

- **导入** `@one-touch/wechat`

- **类型**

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

- **详细信息**

  通过 `moveInterval` 控制移动通知间隔，内部渲染状态由组件维护。

- **示例**

  ```ts
  import type { TransformOptions } from '@one-touch/wechat'

  type Interval = TransformOptions['moveInterval']
  ```

- **相关链接**

  [包文档](../packages/wechat.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/types.ts)

## InertiaOptions {#inertia-options}

配置松手惯性。

- **导入** `@one-touch/wechat`

- **类型**

  ```ts
  type InertiaOptions = {
    maxVelocity?: number
    velocityWindow?: number
    deceleration?: number
  }
  ```

- **详细信息**

  速度上限使用像素每毫秒，采样窗口使用毫秒，衰减参数表示每毫秒保留的速度比例。

- **示例**

  ```ts
  import type { InertiaOptions } from '@one-touch/wechat'

  type SpeedLimit = InertiaOptions['maxVelocity']
  ```

- **相关链接**

  [包文档](../packages/wechat.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/types.ts)

## SpringOptions {#spring-options}

配置微信组件的弹簧运动。

- **导入** `@one-touch/wechat`

- **类型**

  ```ts
  type SpringOptions = {
    stiffness?: number
    damping?: number
    mass?: number
    duration?: number
  }
  ```

- **详细信息**

  刚度、阻尼和质量按秒制计算，最长持续时间以毫秒表示。

- **示例**

  ```ts
  import type { SpringOptions } from '@one-touch/wechat'

  type TimeLimit = SpringOptions['duration']
  ```

- **相关链接**

  [包文档](../packages/wechat.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/types.ts)

## GestureDecision {#gesture-decision}

描述手势激活的判定结果。

- **导入** `@one-touch/wechat`

- **类型**

  ```ts
  type GestureDecision = {
    type: (typeof DECISION_TYPE)[keyof typeof DECISION_TYPE]
    reason: string
  }
  ```

- **详细信息**

  结合 `type` 和 `reason` 检查识别器接受或拒绝输入的原因。

- **示例**

  ```ts
  import type { GestureDecision } from '@one-touch/wechat'

  const explain = (decision: GestureDecision) => decision.reason
  ```

- **相关链接**

  [包文档](../packages/wechat.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/types.ts)

## HandoffDetail {#handoff-detail}

描述一次输入中尚未消费的手指位移。

- **导入** `@one-touch/wechat`

- **类型**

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

- **详细信息**

  结合轴向、阶段和速度将剩余运动转交给外层区域。

- **示例**

  ```ts
  import type { HandoffDetail } from '@one-touch/wechat'

  const remainder = (handoff: HandoffDetail) => handoff.delta
  ```

- **相关链接**

  [包文档](../packages/wechat.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/types.ts)
