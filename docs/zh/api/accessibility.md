---
outline: 2
pageClass: api-detail
---

# 键盘与无障碍 {#overview}

## KeyboardChange {#keyboard-change}

记录键盘编辑的阶段和值。

- **导入** `one-touch/accessibility`、`@one-touch/accessibility`

- **类型**

  ```ts
  interface KeyboardChange<T> {
    readonly phase: (typeof PHASE)[keyof typeof PHASE]
    readonly initial: T
    readonly value: T
  }
  ```

- **详细信息**

  比较 `initial` 和 `value` 可确定预览结果相对初始值的变化。

- **成员**

  - `phase` 当前编辑阶段。
  - `initial` 开始编辑时的值。
  - `value` 当前值或提交值。

- **示例**

  ```ts
  import type { KeyboardChange } from 'one-touch/accessibility'

  const distance = (change: KeyboardChange<number>) =>
    change.value - change.initial
  ```

- **相关链接**

  [包文档](../packages/accessibility.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/accessibility/src/types.ts)

## createAnnouncer() {#create-announcer}

向宿主的实时播报区域发送本地化消息。

- **导入** `one-touch/accessibility`、`@one-touch/accessibility`

- **类型**

  ```ts
  function createAnnouncer(
    publish: (message: string) => void,
  ): (message: string) => boolean
  ```

- **参数**

  - `publish` 向宿主写入播报文本的函数，空字符串用于清空。

- **返回值**

  返回的函数会合并连续相同的消息。

- **示例**

  ```ts
  import { createAnnouncer } from 'one-touch/accessibility'
  const announce = createAnnouncer(console.log)
  announce('Moved to row 2')
  ```

- **相关链接**

  [包文档](../packages/accessibility.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/accessibility/src/feedback.ts)

## createReducedMotion() {#create-reduced-motion}

为每次过渡读取减少动态效果的偏好。

- **导入** `one-touch/accessibility`、`@one-touch/accessibility`

- **类型**

  ```ts
  function createReducedMotion(
    prefersReducedMotion: () => boolean,
  ): (durationMs: number) => number
  ```

- **参数**

  - `prefersReducedMotion` 读取宿主动态效果偏好的函数。

- **详细信息**

  启用后，返回的时长映射函数将动画时间调整为零毫秒。

- **示例**

  ```ts
  import { createReducedMotion } from 'one-touch/accessibility'
  createReducedMotion(() => true)(200) // 0
  ```

- **相关链接**

  [包文档](../packages/accessibility.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/accessibility/src/feedback.ts)

## createKeyboardDrag() {#create-keyboard-drag}

使用方向键移动矩形。

- **导入** `one-touch/accessibility`、`@one-touch/accessibility`

- **类型**

  ```ts
  function createKeyboardDrag(
    step: number,
    options?: MoveOptions,
  ): {
    cancel: () => KeyboardChange<Rect> | undefined
    handle(
      key: string,
      input: Rect,
      repeat?: boolean,
    ): KeyboardChange<Rect> | undefined
  }
  ```

- **参数**

  - `step` 每次按键移动的正距离。
  - `options` 与指针拖动相同的约束。

- **详细信息**

  空格或回车切换编辑状态，Escape 取消本次移动。小于网格间距的位移会累积，超出边界或尺寸限制的位移会被丢弃。

- **示例**

  ```ts
  import { createKeyboardDrag } from 'one-touch/accessibility'
  const edit = createKeyboardDrag(4)
  edit.handle('Enter', { x: 0, y: 0, width: 20, height: 20 })?.phase // 'start'
  ```

- **相关链接**

  [MoveOptions](./movement.md#move-options) · [KeyboardChange](./accessibility.md#keyboard-change) · [Rect](./math-rect.md#rect) · [包文档](../packages/accessibility.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/accessibility/src/editor.ts)

## createKeyboardResize() {#create-keyboard-resize}

使用方向键调整矩形尺寸。

- **导入** `one-touch/accessibility`、`@one-touch/accessibility`

- **类型**

  ```ts
  function createKeyboardResize(
    step: number,
    options: ResizeOptions,
  ): {
    cancel: () => KeyboardChange<Rect> | undefined
    handle(
      key: string,
      input: Rect,
      repeat?: boolean,
    ): KeyboardChange<Rect> | undefined
  }
  ```

- **参数**

  - `step` 每次按键调整的正距离。
  - `options` 手柄和尺寸限制。

- **详细信息**

  空格或回车切换编辑状态，Escape 取消本次调整。小于网格间距的位移会累积，超出边界或尺寸限制的位移会被丢弃。

- **示例**

  ```ts
  import { createKeyboardResize } from 'one-touch/accessibility'
  const edit = createKeyboardResize(4, { edges: { right: true } })
  edit.handle('Enter', { x: 0, y: 0, width: 20, height: 20 })?.phase // 'start'
  ```

- **相关链接**

  [ResizeOptions](./movement.md#resize-options) · [KeyboardChange](./accessibility.md#keyboard-change) · [Rect](./math-rect.md#rect) · [包文档](../packages/accessibility.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/accessibility/src/editor.ts)

## createKeyboardSort() {#create-keyboard-sort}

用方向键、`Home` 和 `End` 预览插入位置。

- **导入** `one-touch/accessibility`、`@one-touch/accessibility`

- **类型**

  ```ts
  function createKeyboardSort(
    count: number,
    columns: number,
  ): {
    cancel: () => KeyboardChange<number> | undefined
    handle(
      key: string,
      input: number,
      repeat?: boolean,
    ): KeyboardChange<number> | undefined
  }
  ```

- **参数**

  - `count` 项目数量。
  - `columns` 每行列数，垂直列表使用 1。

- **返回值**

  返回的编辑器同时报告原始索引和目标索引。

- **示例**

  ```ts
  import { createKeyboardSort } from 'one-touch/accessibility'
  const sort = createKeyboardSort(3, 1)
  sort.handle(' ', 0)
  sort.handle('ArrowDown', 0)?.value // 1
  ```

- **相关链接**

  [KeyboardChange](./accessibility.md#keyboard-change) · [包文档](../packages/accessibility.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/accessibility/src/editor.ts)

## createKeyboardNavigation() {#create-keyboard-navigation}

在按行排列的网格中移动焦点。

- **导入** `one-touch/accessibility`、`@one-touch/accessibility`

- **类型**

  ```ts
  function createKeyboardNavigation(
    count: number,
    columns: number,
    disabled?: readonly number[],
  ): (index: number, key: string) => number | undefined
  ```

- **参数**

  - `count` 位置总数。
  - `columns` 每行列数。
  - `disabled` 需要跳过的索引。

- **详细信息**

  到达边界时保留当前索引，遇到无关按键时返回 `undefined`。

- **示例**

  ```ts
  import { createKeyboardNavigation } from 'one-touch/accessibility'
  createKeyboardNavigation(6, 3, [1])(0, 'ArrowRight') // 2
  ```

- **相关链接**

  [包文档](../packages/accessibility.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/accessibility/src/navigation.ts)

## createFocusManager() {#create-focus-manager}

管理一组控件中唯一的 Tab 停靠点。

- **导入** `one-touch/accessibility`、`@one-touch/accessibility`

- **类型**

  ```ts
  function createFocusManager(
    count: number,
    columns: number,
    focus: (index: number) => void,
    disabled?: readonly number[],
  ): {
    readonly index: number
    tabIndex: (index: number) => -1 | 0
    sync(index: number): boolean
    handle(key: string): boolean
  }
  ```

- **参数**

  - `count` 项目数量。
  - `columns` 每行列数。
  - `focus` 目标变化时调用的聚焦函数。
  - `disabled` 不可用的索引。

- **详细信息**

  移动后请求宿主同步焦点，空分组没有停靠点。

- **示例**

  ```ts
  import { createFocusManager } from 'one-touch/accessibility'
  const group = createFocusManager(3, 1, console.log)
  group.handle('ArrowDown')
  ```

- **相关链接**

  [包文档](../packages/accessibility.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/accessibility/src/navigation.ts)
