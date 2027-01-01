---
outline: 2
pageClass: api-detail
---

# 微信组件回放 {#overview}

## ReplayOptions {#replay-options}

配置微信组件的同步回放。

- **导入** `@one-touch/wechat`

- **类型**

  ```ts
  type ReplayOptions = {
    gesture?: Motion
    includeAnimation?: boolean
    includeDecisions?: boolean
    frameInterval?: number
  }
  ```

- **详细信息**

  可选择是否包含决策和松手动画，`frameInterval` 只控制松手动画的采样间隔。

- **示例**

  ```ts
  import type { ReplayOptions } from '@one-touch/wechat'

  const playback: ReplayOptions = { includeAnimation: true, frameInterval: 16 }
  ```

- **相关链接**

  [包文档](../packages/wechat.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/replay/replay.ts)

## ReplaySample {#replay-sample}

表示一帧输入或模拟动画。

- **导入** `@one-touch/wechat`

- **类型**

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

- **详细信息**

  使用时间戳关联变换状态、识别结果和移交信息，坐标单位为客户端像素。

- **示例**

  ```ts
  import type { ReplaySample } from '@one-touch/wechat'

  const readView = (sample: ReplaySample) => sample.view
  ```

- **相关链接**

  [TransformState](./wechat-motion.md#transform-state) · [GestureDecision](./wechat-motion.md#gesture-decision) · [HandoffDetail](./wechat-motion.md#handoff-detail) · [包文档](../packages/wechat.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/replay/replay.ts)

## ReplaySource {#replay-source}

定义组件可回放的数据来源。

- **导入** `@one-touch/wechat`

- **类型**

  ```ts
  type ReplaySource =
    | readonly Touch[]
    | {
        readonly version: number
        readonly frames: readonly Omit<GestureInput, 'rawEvent'>[]
      }
  ```

- **详细信息**

  支持原生触摸输入和开发工具录制的第一版记录。手势组件回放会保留 `isHandoff`，移交帧不会触发点击或长按。录制结束时若仍有触点，时钟停在最后一帧。全部抬起后才会继续执行延迟确认。

- **示例**

  ```ts
  import type { ReplaySource } from '@one-touch/wechat'

  const empty: ReplaySource = []
  ```

- **相关链接**

  [GestureInput](./core.md#gesture-input) · [包文档](../packages/wechat.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/replay/frames.ts)

## ScenarioStep {#scenario-step}

描述虚拟时间线中的一步操作。

- **导入** `@one-touch/wechat`

- **类型**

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

- **详细信息**

  触摸记录从当前时刻开始，使用等待步骤推进动画。

- **示例**

  ```ts
  import type { ScenarioStep } from '@one-touch/wechat'

  const pause: ScenarioStep = { type: 'wait', duration: 200 }
  ```

- **相关链接**

  [ReplaySource](./wechat-replay.md#replay-source) · [包文档](../packages/wechat.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/wechat/src/replay/scenarioTarget.ts)
