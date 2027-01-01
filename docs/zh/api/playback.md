---
outline: 2
pageClass: api-detail
---

# 播放控制 {#overview}

## animate() {#animate}

立即播放一段运动。

- **导入** `one-touch/animation`、`@one-touch/animation`

- **类型**

  ```ts
  function animate<T extends AnimationSample>(
    sample: (elapsed: number) => T,
    options: PlaybackOptions<T>,
  ): {
    getStatus: () => 'cancelled' | 'completed' | 'idle' | 'paused' | 'running'
    play(): void
    pause(): void
    resume(): void
    cancel(): void
  }
  ```

- **参数**

  - `sample` 根据经过的毫秒数返回运动样本的函数。
  - `options` 渲染函数、帧调度器和生命周期回调。

- **返回值**

  返回运行中的控制器，可使用与组合时间线相同的播放控制方法。

- **示例**

  ```ts
  import { animate } from 'one-touch/animation'
  import { createSpring } from 'one-touch/physics'
  const player = animate(createSpring(0, 100), {
    onUpdate: s => console.log(s.value),
  })
  player.cancel()
  ```

- **相关链接**

  [AnimationSample](./playback.md#animation-sample) · [PlaybackOptions](./playback.md#playback-options) · [包文档](../packages/animation.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/animation/src/controller.ts)

## createAnimationController() {#create-animation-controller}

创建处于空闲状态的播放控制器。

- **导入** `one-touch/animation`、`@one-touch/animation`

- **类型**

  ```ts
  function createAnimationController(
    timeline: Timeline,
    options?: AnimationOptions,
  ): {
    getStatus: () => 'cancelled' | 'completed' | 'idle' | 'paused' | 'running'
    play(): void
    pause(): void
    resume(): void
    cancel(): void
  }
  ```

- **参数**

  - `timeline` 可复用的单段或组合时间线。
  - `options` 帧调度器与完成、取消回调。

- **详细信息**

  开始或恢复后的首帧时间增量为零，旧调度回调会被忽略。

- **示例**

  ```ts
  import { createAnimationController, delay } from 'one-touch/animation'
  const player = createAnimationController(delay(250))
  player.play()
  player.pause()
  player.resume()
  player.cancel()
  ```

- **相关链接**

  [Timeline](./animation.md#timeline) · [AnimationOptions](./playback.md#animation-options) · [包文档](../packages/animation.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/animation/src/controller.ts)

## AnimationOptions {#animation-options}

配置动画调度和结束通知。

- **导入** `one-touch/animation`、`@one-touch/animation`

- **类型**

  ```ts
  interface AnimationOptions {
    scheduler?: FrameScheduler
    onComplete?: () => void
    onCancel?: () => void
  }
  ```

- **详细信息**

  分别处理自然完成和主动取消。

- **成员**

  - `scheduler` 帧调度器。
  - `onComplete` 自然结束时执行一次。
  - `onCancel` 完成前主动取消时执行一次。

- **示例**

  ```ts
  import type { AnimationOptions } from 'one-touch/animation'

  const options: AnimationOptions = { onComplete: () => console.log('done') }
  ```

- **相关链接**

  [FrameScheduler](./playback.md#frame-scheduler) · [包文档](../packages/animation.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/animation/src/types.ts)

## AnimationSample {#animation-sample}

定义动画采样的完成标志。

- **导入** `one-touch/animation`、`@one-touch/animation`

- **类型**

  ```ts
  interface AnimationSample {
    readonly isDone: boolean
  }
  ```

- **详细信息**

  采样器通过 `isDone` 告知控制器何时停止请求新帧。

- **成员**

  - `isDone` 渲染本帧后是否停止采样。

- **示例**

  ```ts
  import type { AnimationSample } from 'one-touch/animation'

  const finished = (sample: AnimationSample) => sample.isDone
  ```

- **相关链接**

  [包文档](../packages/animation.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/animation/src/types.ts)

## FrameScheduler {#frame-scheduler}

提供一次性异步帧调度。

- **导入** `one-touch/animation`、`@one-touch/animation`

- **类型**

  ```ts
  interface FrameScheduler {
    request: (callback: (time: number) => void) => number
    cancel: (handle: number) => void
  }
  ```

- **详细信息**

  时间戳使用单调递增的毫秒数，并支持取消尚未执行的请求。

- **成员**

  - `request` 请求下一帧并返回取消句柄。
  - `cancel` 取消尚未执行的帧请求。

- **示例**

  ```ts
  import type { FrameScheduler } from 'one-touch/animation'

  type RequestFrame = FrameScheduler['request']
  ```

- **相关链接**

  [包文档](../packages/animation.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/animation/src/types.ts)

## PlaybackOptions {#playback-options}

定义播放过程中的更新回调。

- **导入** `one-touch/animation`、`@one-touch/animation`

- **类型**

  ```ts
  interface PlaybackOptions<T> extends AnimationOptions {
    onUpdate: (sample: T) => void
  }
  ```

- **详细信息**

  `onUpdate` 接收采样器输出的完整样本。

- **成员**

  - `onUpdate` 接收每次采样的完整结果，包括最后一帧。

- **示例**

  ```ts
  import type { PlaybackOptions } from 'one-touch/animation'

  type Update = PlaybackOptions<number>['onUpdate']
  ```

- **相关链接**

  [AnimationOptions](./playback.md#animation-options) · [包文档](../packages/animation.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/animation/src/types.ts)
