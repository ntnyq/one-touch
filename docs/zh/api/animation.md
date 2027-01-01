---
outline: 2
pageClass: api-detail
---

# 时间线 {#overview}

## createTimeline() {#create-timeline}

将运动采样器与渲染函数绑定为可复用时间线。

- **导入** `one-touch/animation`、`@one-touch/animation`

- **类型**

  ```ts
  function createTimeline<T extends AnimationSample>(
    sample: (elapsed: number) => T,
    onUpdate: (sample: T) => void,
  ): Timeline
  ```

- **参数**

  - `sample` 按经过的毫秒数采样的函数。
  - `onUpdate` 渲染每个完整样本的回调。

- **详细信息**

  每次播放从零毫秒开始，在首个完成样本处结束。

- **示例**

  ```ts
  import { createTimeline } from 'one-touch/animation'
  import { createSpring } from 'one-touch/physics'
  const slide = createTimeline(createSpring(0, 100), s => console.log(s.value))
  slide()(0)
  ```

- **相关链接**

  [AnimationSample](./playback.md#animation-sample) · [Timeline](./animation.md#timeline) · [包文档](../packages/animation.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/animation/src/timeline.ts)

## delay() {#delay}

创建一段无渲染的等待时间。

- **导入** `one-touch/animation`、`@one-touch/animation`

- **类型**

  ```ts
  function delay(duration: number): Timeline
  ```

- **参数**

  - `duration` 有限且非负的等待毫秒数。

- **详细信息**

  超过等待时长的帧时间会传给下一步。

- **示例**

  ```ts
  import { delay } from 'one-touch/animation'
  delay(20)()(25) // 20
  ```

- **相关链接**

  [Timeline](./animation.md#timeline) · [包文档](../packages/animation.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/animation/src/timeline.ts)

## parallel() {#parallel}

同时启动多个时间线。

- **导入** `one-touch/animation`、`@one-touch/animation`

- **类型**

  ```ts
  function parallel(...children: Timeline[]): Timeline
  ```

- **参数**

  - `children` 共享同一时钟的子时间线。

- **详细信息**

  已完成的子项停止执行，最后一个子项结束时整体完成。

- **示例**

  ```ts
  import { parallel, delay } from 'one-touch/animation'
  parallel(delay(10), delay(20))()(25) // 20
  ```

- **相关链接**

  [Timeline](./animation.md#timeline) · [包文档](../packages/animation.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/animation/src/timeline.ts)

## repeat() {#repeat}

重复播放时间线。

- **导入** `one-touch/animation`、`@one-touch/animation`

- **类型**

  ```ts
  function repeat(child: Timeline, count: number): Timeline
  ```

- **参数**

  - `child` 每轮重新开始的时间线。
  - `count` 总播放次数，须为非负安全整数。

- **详细信息**

  每轮重新创建播放状态，次数为零时直接跳过。

- **示例**

  ```ts
  import { repeat, delay } from 'one-touch/animation'
  repeat(delay(5), 3)()(15) // 15
  ```

- **相关链接**

  [Timeline](./animation.md#timeline) · [包文档](../packages/animation.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/animation/src/timeline.ts)

## sequence() {#sequence}

按参数顺序播放时间线。

- **导入** `one-touch/animation`、`@one-touch/animation`

- **类型**

  ```ts
  function sequence(...children: Timeline[]): Timeline
  ```

- **参数**

  - `children` 依次播放一次的子时间线。

- **详细信息**

  上一段结束后进入下一段，最后一段结束时整体完成。

- **示例**

  ```ts
  import { sequence, delay } from 'one-touch/animation'
  sequence(delay(10), delay(20))()(35) // 30
  ```

- **相关链接**

  [Timeline](./animation.md#timeline) · [包文档](../packages/animation.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/animation/src/timeline.ts)

## Timeline {#timeline}

描述可重复创建的独立播放状态。

- **导入** `one-touch/animation`、`@one-touch/animation`

- **类型**

  ```ts
  type Timeline = () => (
    elapsed: number,
    isActive?: () => boolean,
  ) => number | undefined
  ```

- **详细信息**

  每步接收已过去的毫秒数，完成时返回完成时间，尚未完成时返回 `undefined`。

- **示例**

  ```ts
  import type { Timeline } from 'one-touch/animation'

  const wait: Timeline = () => elapsed => (elapsed >= 100 ? 100 : undefined)
  ```

- **相关链接**

  [包文档](../packages/animation.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/animation/src/types.ts)
