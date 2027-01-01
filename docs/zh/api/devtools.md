---
outline: 2
pageClass: api-detail
---

# 录制与回放 {#overview}

## createRecorder() {#create-recorder}

跨会话记录已接受的输入帧。

- **导入** `one-touch/devtools`、`@one-touch/devtools`

- **类型**

  ```ts
  function createRecorder(): {
    start(): void
    onInput: (frame: GestureFrame) => void
    stop(): Recording
  }
  ```

- **详细信息**

  把返回的 `onInput` 接到管理器，停止录制后可将快照交给 `replay`。

- **示例**

  ```ts
  import { createGesture } from 'one-touch'
  import { createRecorder } from 'one-touch/devtools'
  const recorder = createRecorder()
  const gesture = createGesture({ onInput: recorder.onInput })
  recorder.start()
  gesture.feed({
    type: 'start',
    timeStamp: 12,
    points: [{ id: 1, x: 0, y: 0 }],
    changedPoints: [],
  })
  recorder.stop().frames[0]?.timeStamp // 0
  ```

- **相关链接**

  [GestureFrame](./core.md#gesture-frame) · [Recording](./devtools.md#recording) · [包文档](../packages/devtools.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/devtools/src/recorder.ts)

## replay() {#replay}

使用共享逻辑时钟向新管理器回放录制内容。

- **导入** `one-touch/devtools`、`@one-touch/devtools`

- **类型**

  ```ts
  function replay(
    recording: Recording | string,
    create: (clock: GestureClock) => GestureInstance,
    { speed }?: ReplayOptions,
  ): Promise<void>
  ```

- **参数**

  - `recording` 录制对象或序列化后的 JSON。
  - `create` 接收回放时钟的管理器工厂。
  - `options` 播放速度设置。

- **详细信息**

  等待已结束会话的延迟确认完成，回放结束后销毁管理器。

- **示例**

  ```ts
  import { createGesture } from 'one-touch'
  import { replay } from 'one-touch/devtools'
  await replay({ version: 1, frames: [] }, clock =>
    createGesture({ clock, onTap: console.log }),
  )
  ```

- **相关链接**

  [Recording](./devtools.md#recording) · [GestureClock](./manager.md#gesture-clock) · [ReplayOptions](./devtools.md#replay-options) · [包文档](../packages/devtools.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/devtools/src/replay.ts)

## inspectRecording() {#inspect-recording}

将每帧输入与对应的追踪记录建立索引。

- **导入** `one-touch/devtools`、`@one-touch/devtools`

- **类型**

  ```ts
  function inspectRecording(
    recording: Recording | string,
    create: (options: {
      clock: GestureClock
      trace: (entry: GestureTrace) => void
    }) => GestureInstance,
  ): {
    frame: Omit<GestureInput<unknown>, 'rawEvent'>
    entries: GestureTrace[]
  }[]
  ```

- **参数**

  - `recording` 录制对象或 JSON 字符串。
  - `create` 使用给定时钟和追踪回调创建管理器的函数。

- **详细信息**

  定位到某帧时可直接读取结果。输入前已到期的定时任务排在该帧输入之前。

- **示例**

  ```ts
  import { createGesture } from 'one-touch'
  import { inspectRecording } from 'one-touch/devtools'
  const steps = inspectRecording({ version: 1, frames: [] }, options =>
    createGesture(options),
  )
  steps.length // 0
  ```

- **相关链接**

  [Recording](./devtools.md#recording) · [GestureClock](./manager.md#gesture-clock) · [GestureTrace](./manager.md#gesture-trace) · [GestureInput](./core.md#gesture-input) · [包文档](../packages/devtools.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/devtools/src/inspect.ts)

## Recording {#recording}

描述可序列化的输入记录。

- **导入** `one-touch/devtools`、`@one-touch/devtools`

- **类型**

  ```ts
  interface Recording {
    readonly version: typeof RECORDING_VERSION
    readonly frames: readonly Omit<GestureInput, 'rawEvent'>[]
  }
  ```

- **详细信息**

  `version` 标明格式，`frames` 按原始调度顺序保存快照。

- **成员**

  - `version` 记录格式版本。
  - `frames` 按调度顺序保存的输入帧。

- **示例**

  ```ts
  import type { Recording } from 'one-touch/devtools'

  const frameCount = (recording: Recording) => recording.frames.length
  ```

- **相关链接**

  [GestureInput](./core.md#gesture-input) · [包文档](../packages/devtools.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/devtools/src/types.ts)

## ReplayOptions {#replay-options}

设置回放节奏。

- **导入** `one-touch/devtools`、`@one-touch/devtools`

- **类型**

  ```ts
  interface ReplayOptions {
    speed?: number
  }
  ```

- **详细信息**

  `speed` 控制实际播放速度，适合减速检查事件顺序。

- **成员**

  - `speed` 相对于原始时间的播放速度倍率。

- **示例**

  ```ts
  import type { ReplayOptions } from 'one-touch/devtools'

  const playback: ReplayOptions = { speed: 0.5 }
  ```

- **相关链接**

  [包文档](../packages/devtools.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/devtools/src/types.ts)
