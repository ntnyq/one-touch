---
outline: 2
pageClass: api-detail
---

# 排序与放置 {#overview}

## createSortable() {#create-sortable}

根据指针越过列表项中心的位置计算排序。

- **导入** `one-touch/interactions`、`@one-touch/interactions`

- **类型**

  ```ts
  function createSortable(options?: SortableOptions): <T extends Rect>(
    items: readonly T[],
    fromIndex: number,
    pointer: Point,
  ) => {
    fromIndex: number
    toIndex: number
    items: T[]
  }
  ```

- **参数**

  - `options` 列表排列方向。

- **详细信息**

  使用原始列表、源索引和指针位置确定插入位置。

- **示例**

  ```ts
  import { createSortable } from 'one-touch/interactions'
  const box = { x: 0, y: 0, width: 10, height: 10 }
  createSortable()([box, { ...box, y: 10 }], 0, { x: 0, y: 15 }).toIndex // 1
  ```

- **相关链接**

  [SortableOptions](./sorting.md#sortable-options) · [Rect](./math-rect.md#rect) · [Point](./math-geometry.md#point) · [包文档](../packages/interactions.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/sortable.ts)

## createReorder() {#create-reorder}

拖过网格单元时交换项目。

- **导入** `one-touch/interactions`、`@one-touch/interactions`

- **类型**

  ```ts
  function createReorder(): <T extends Rect>(
    items: readonly T[],
    fromIndex: number,
    pointer: Point,
  ) => {
    items: T[]
    fromIndex: number
    toIndex: number
  }
  ```

- **详细信息**

  传入布局、源索引和指针位置，指针位于间隙时保留原顺序。

- **示例**

  ```ts
  import { createReorder } from 'one-touch/interactions'
  const box = { x: 0, y: 0, width: 2, height: 2 }
  createReorder()([box, { ...box, x: 4 }], 0, { x: 5, y: 1 }).toIndex // 1
  ```

- **相关链接**

  [Rect](./math-rect.md#rect) · [Point](./math-geometry.md#point) · [包文档](../packages/interactions.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/group.ts)

## createDropzone() {#create-dropzone}

管理一次拖放中的动态目标。

- **导入** `one-touch/interactions`、`@one-touch/interactions`

- **类型**

  ```ts
  function createDropzone<T = unknown>(
    initial?: DropzoneOptions<T>,
  ): {
    register: (options: DropzoneOptions<T>) => () => void
    update: (item: T, pointer: Point, rect: Rect) => void
    refresh: () => void
    drop: () => boolean
    cancel: () => void
    destroy: () => void
  }
  ```

- **参数**

  - `initial` 可选的初始放置目标。

- **详细信息**

  注册目标后持续更新悬停状态，松手时提交一次放置，也可取消或销毁。

- **示例**

  ```ts
  import { createDropzone } from 'one-touch/interactions'
  const rect = { x: 0, y: 0, width: 100, height: 50 }
  const zones = createDropzone<string>({
    getRect: () => rect,
    onDrop: console.log,
  })
  zones.update('card', { x: 20, y: 20 }, rect)
  zones.drop()
  zones.destroy()
  ```

- **相关链接**

  [DropzoneOptions](./sorting.md#dropzone-options) · [Point](./math-geometry.md#point) · [Rect](./math-rect.md#rect) · [包文档](../packages/interactions.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/dropzone.ts)

## SortableOptions {#sortable-options}

配置一维列表的排序方向。

- **导入** `one-touch/interactions`、`@one-touch/interactions`

- **类型**

  ```ts
  interface SortableOptions {
    readonly horizontal?: boolean
  }
  ```

- **详细信息**

  横向排列时使用水平坐标判断是否越过项目中心。

- **成员**

  - `horizontal` 是否按水平方向排序。

- **示例**

  ```ts
  import type { SortableOptions } from 'one-touch/interactions'

  const options: SortableOptions = { horizontal: true }
  ```

- **相关链接**

  [包文档](../packages/interactions.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/types.ts)

## DropEvent {#drop-event}

描述当前拖动对象和目标几何信息。

- **导入** `one-touch/interactions`、`@one-touch/interactions`

- **类型**

  ```ts
  interface DropEvent<T> {
    item: T
    pointer: Point
    rect: Rect
    target: Rect
  }
  ```

- **详细信息**

  指针、拖动矩形和目标位置应处于同一坐标系。

- **成员**

  - `item` 正在拖动的对象。
  - `pointer` 当前指针位置。
  - `rect` 拖动对象的矩形。
  - `target` 当前目标区域。

- **示例**

  ```ts
  import type { DropEvent } from 'one-touch/interactions'

  const itemId = (event: DropEvent<string>) => event.item
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [Rect](./math-rect.md#rect) · [包文档](../packages/interactions.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/types.ts)

## DropzoneOptions {#dropzone-options}

配置目标区域的接受规则和事件回调。

- **导入** `one-touch/interactions`、`@one-touch/interactions`

- **类型**

  ```ts
  interface DropzoneOptions<T> {
    getRect: () => Rect
    accept?: (item: T) => boolean
    priority?: number
    overlap?:
      | (typeof OVERLAP)[keyof typeof OVERLAP]
      | number
      | ((event: DropEvent<T>) => boolean)
    onEnter?: (event: DropEvent<T>) => void
    onMove?: (event: DropEvent<T>) => void
    onLeave?: (event: DropEvent<T>) => void
    onDrop?: (event: DropEvent<T>) => void
  }
  ```

- **详细信息**

  通过 `getRect` 获取实时位置，用优先级和重叠条件选择目标。

- **成员**

  - `getRect` 读取目标矩形。
  - `accept` 判断是否接受拖动对象。
  - `priority` 目标选择优先级。
  - `overlap` 重叠要求。
  - `onEnter` 进入区域时触发。
  - `onMove` 区域内移动时触发。
  - `onLeave` 离开区域时触发。
  - `onDrop` 确认放置时触发。

- **示例**

  ```ts
  import type { DropzoneOptions } from 'one-touch/interactions'

  type Accept = DropzoneOptions<string>['accept']
  ```

- **相关链接**

  [Rect](./math-rect.md#rect) · [DropEvent](./sorting.md#drop-event) · [包文档](../packages/interactions.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/types.ts)
