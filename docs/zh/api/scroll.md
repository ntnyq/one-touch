---
outline: 2
pageClass: api-detail
---

# 嵌套滚动 {#overview}

## createScroll() {#create-scroll}

计算滚动范围和初始偏移。

- **导入** `one-touch/scroll`、`@one-touch/scroll`

- **类型**

  ```ts
  function createScroll(
    content: number,
    viewport: number,
    offset?: number,
  ): ScrollState
  ```

- **参数**

  - `content` 非负内容长度。
  - `viewport` 非负可见长度。
  - `offset` 初始偏移量。

- **详细信息**

  将偏移限制在范围内，内容完全可见时范围和偏移均为零。

- **示例**

  ```ts
  import { createScroll } from '@one-touch/scroll'
  createScroll(100, 40, 70) // {max:60,offset:60}
  ```

- **相关链接**

  [ScrollState](./scroll.md#scroll-state) · [包文档](../packages/scroll.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/scroll/src/core.ts)

## scrollBy() {#scroll-by}

从内到外分配一次滚动位移。

- **导入** `one-touch/scroll`、`@one-touch/scroll`

- **类型**

  ```ts
  function scrollBy(states: readonly ScrollState[], delta: number): ScrollResult
  ```

- **参数**

  - `states` 从内到外排列的边界和位置。
  - `delta` 有符号位移，正值指向末端。

- **返回值**

  返回更新后的状态、剩余位移和下一可滚动区域的索引，全部到达边界时索引为 -1。

- **示例**

  ```ts
  import { createScroll, scrollBy } from '@one-touch/scroll'
  scrollBy([createScroll(50, 40)], 15).remaining // 5
  ```

- **相关链接**

  [ScrollState](./scroll.md#scroll-state) · [ScrollResult](./scroll.md#scroll-result) · [包文档](../packages/scroll.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/scroll/src/core.ts)

## createScrollInertia() {#create-scroll-inertia}

在嵌套区域间连续采样同一次惯性衰减。

- **导入** `one-touch/scroll`、`@one-touch/scroll`

- **类型**

  ```ts
  function createScrollInertia(
    states: readonly ScrollState[],
    velocity: number,
    options?: DecayOptions,
  ): (elapsed: number) => {
    states: readonly ScrollState[]
    remaining: number
    activeIndex: number
    velocity: number
    isDone: boolean
  }
  ```

- **参数**

  - `states` 从内到外排列的松手位置。
  - `velocity` 每毫秒的有符号布局位移。
  - `options` 衰减系数和停止速度。

- **详细信息**

  跨越边界时沿用原时间线，传入松手后经过的毫秒数。

- **示例**

  ```ts
  import { createScroll, createScrollInertia } from '@one-touch/scroll'
  const sample = createScrollInertia([createScroll(100, 40)], 1)
  sample(1000).isDone
  ```

- **相关链接**

  [ScrollState](./scroll.md#scroll-state) · [DecayOptions](./physics.md#decay-options) · [包文档](../packages/scroll.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/scroll/src/core.ts)

## ScrollState {#scroll-state}

描述单轴滚动区域。

- **导入** `one-touch/scroll`、`@one-touch/scroll`

- **类型**

  ```ts
  interface ScrollState {
    readonly offset: number
    readonly max: number
  }
  ```

- **详细信息**

  `offset` 表示当前偏移，`max` 表示最大偏移，均使用布局单位。

- **成员**

  - `offset` 当前滚动偏移。
  - `max` 最大滚动偏移。

- **示例**

  ```ts
  import type { ScrollState } from 'one-touch/scroll'

  const scroll: ScrollState = { offset: 0, max: 240 }
  ```

- **相关链接**

  [包文档](../packages/scroll.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/scroll/src/core.ts)

## ScrollResult {#scroll-result}

描述从内向外分配位移的结果。

- **导入** `one-touch/scroll`、`@one-touch/scroll`

- **类型**

  ```ts
  interface ScrollResult {
    readonly states: readonly ScrollState[]
    readonly remaining: number
    readonly activeIndex: number
  }
  ```

- **详细信息**

  通过 `remaining` 取得未消费的位移，通过 `activeIndex` 确定下一滚动区域。

- **成员**

  - `states` 各区域更新后的滚动状态。
  - `remaining` 尚未消费的有符号位移。
  - `activeIndex` 下一可滚动区域的索引。

- **示例**

  ```ts
  import type { ScrollResult } from 'one-touch/scroll'

  const remainder = (result: ScrollResult) => result.remaining
  ```

- **相关链接**

  [ScrollState](./scroll.md#scroll-state) · [包文档](../packages/scroll.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/scroll/src/core.ts)
