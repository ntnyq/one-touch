---
outline: 2
pageClass: api-detail
---

# 调试与性能分析 {#overview}

## createDebugger() {#create-debugger}

创建轻量的手势调试器。

- **导入** `one-touch/devtools`、`@one-touch/devtools`

- **类型**

  ```ts
  function createDebugger(): {
    trace: (entry: GestureTrace) => void
    getState(): {
      contacts: number
      isDestroyed: boolean
      timeline: GestureTrace[]
      failures: ({
        readonly timeStamp: number
      } & {
        readonly kind: typeof TRACE.failure
        readonly plugin: string
        readonly reason: string
      })[]
    }
    getPluginStats(inventory?: readonly { readonly name: string }[]): {
      plugin: string
      phase: Extract<GestureTrace, { kind: 'lifecycle' }>['phase']
      count: number
      totalMs: number
      meanMs: number
      p95Ms: number
      maxMs: number
    }[]
    clear(): void
  }
  ```

- **详细信息**

  将追踪回调传给管理器，读取或清空历史记录。记录只包含调度信息，不持有原生事件或手势载荷。

- **插件统计**

  启用 [生命周期计时](./manager.md#manager-options) 后，`getPluginStats()` 按插件和阶段汇总自上次清空以来的调用次数、总耗时、平均值、第 95 百分位数和最大值。耗时单位为毫秒，统计包含抛出异常的调用。传入 `manager.getPlugins()` 可按注册顺序排列结果。

- **示例**

  ```ts
  import { createGesture } from 'one-touch'
  import { createDebugger } from 'one-touch/devtools'
  const inspector = createDebugger()
  createGesture({ trace: inspector.trace }).destroy()
  inspector.getState().isDestroyed
  ```

- **相关链接**

  [GestureTrace](./manager.md#gesture-trace) · [TRACE](./manager.md#trace) · [包文档](../packages/devtools.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/devtools/src/debugger.ts)

## createLiveDebugger() {#create-live-debugger}

跟踪当前会话的运动和各识别器的最新决策。

- **导入** `one-touch/devtools`、`@one-touch/devtools`

- **类型**

  ```ts
  function createLiveDebugger(notify?: () => void): {
    trace(entry: GestureTrace): void
    onInput(frame: GestureFrame): void
    getState(): {
      frameIndex: number
      sample:
        | {
            speed: number
            direction: 'down' | 'left' | 'none' | 'right' | 'up'
            type: InputType
            points: readonly TouchPoint[]
            center: Point
            timeStamp: number
            duration: number
          }
        | undefined
      debug: {
        timeStamp: number
        kind: typeof TRACE.debug
        plugin: string
        label: string
        value: PluginDebugValue
        frameIndex: number
      }[]
      decisions: (
        | {
            timeStamp: number
            kind: typeof TRACE.event
            plugin: string
            event: string
            frameIndex: number
          }
        | {
            timeStamp: number
            kind: typeof TRACE.failure
            plugin: string
            reason: string
            frameIndex: number
          }
      )[]
    }
  }
  ```

- **参数**

  - `notify` 数据变化时通知视图更新的回调。

- **详细信息**

  将两个回调连接到同一管理器，读取独立快照用于渲染。

- **示例**

  ```ts
  import { createGesture } from 'one-touch'
  import { createLiveDebugger } from 'one-touch/devtools'
  const live = createLiveDebugger()
  const gesture = createGesture({ trace: live.trace, onInput: live.onInput })
  console.log(live.getState().decisions)
  gesture.destroy()
  ```

- **相关链接**

  [GestureTrace](./manager.md#gesture-trace) · [GestureFrame](./core.md#gesture-frame) · [InputType](./core.md#input-type-union) · [TouchPoint](./core.md#touch-point) · [包文档](../packages/devtools.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/devtools/src/live.ts)

## createGestureProfiler() {#create-gesture-profiler}

记录可回放的输入并测量同步识别耗时。

- **导入** `one-touch/devtools`、`@one-touch/devtools`

- **类型**

  ```ts
  function createGestureProfiler(options: {
    now: () => number
    sharedTimeOrigin?: boolean
    maxFrames?: number
  }): {
    start(): void
    trace(entry: GestureTrace): void
    onInput(frame: GestureFrame): void
    stop(): {
      version: typeof RECORDING_VERSION
      frames: readonly Omit<GestureInput, 'rawEvent'>[]
      metrics: {
        truncated: boolean
        dispatches: number
        events: {
          [k: string]: number
        }
        recognitionMs: {
          count: number
          mean: number | null
          p95: number | null
          max: number | null
        }
        inputLatencyMs: {
          count: number
          mean: number | null
          p95: number | null
          max: number | null
        }
      }
    }
  }
  ```

- **参数**

  - `options` 毫秒时钟、输入时间原点和最大帧数。

- **详细信息**

  计时包含订阅回调，每次采集都有容量限制。

- **示例**

  ```ts
  import { createGesture } from 'one-touch'
  import { createGestureProfiler } from 'one-touch/devtools'
  const profile = createGestureProfiler({ now: Date.now })
  const gesture = createGesture({
    trace: profile.trace,
    onInput: profile.onInput,
  })
  profile.start()
  console.log(profile.stop().metrics)
  gesture.destroy()
  ```

- **相关链接**

  [GestureTrace](./manager.md#gesture-trace) · [GestureFrame](./core.md#gesture-frame) · [GestureInput](./core.md#gesture-input) · [包文档](../packages/devtools.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/devtools/src/profile.ts)
