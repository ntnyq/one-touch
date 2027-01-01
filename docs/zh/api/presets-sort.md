---
outline: 2
pageClass: api-detail
---

# 排序与看板 {#overview}

## createDragSortPreset() {#create-drag-sort-preset}

长按后对等高列表项进行拖动排序。

- **导入** `one-touch/presets`、`@one-touch/presets`

- **类型**

  ```ts
  function createDragSortPreset<
    const P extends readonly PluginRegistration[] = readonly [],
  >(
    options: {
      count: number
      rowHeight: number
      getScrollTop?: () => number
      hold?: AdvancedOptions['longPressPan']
      preview: (
        move: {
          from: number
          to: number
          offset: number
        } | null,
      ) => void
      commit: (from: number, to: number) => void
    },
    ...settings: HookArguments<P, SortHooks<P>>
  ): GestureManager<readonly [ReturnType<typeof createLongPressPan>, ...P]> & {
    refresh: () => void
  }
  ```

- **参数**

  - `options` 行布局、长按限制、预览与提交回调。
  - `settings` 时钟、坐标映射、诊断回调、附加插件及其配置 `settings.options`。

- **详细信息**

  坐标相对于列表，取消或抬起时清除排序预览。

- **示例**

  ```ts
  import { createDragSortPreset } from 'one-touch/presets'
  const list = createDragSortPreset({
    count: 5,
    rowHeight: 48,
    preview: console.log,
    commit: console.log,
  })
  list.destroy()
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [AdvancedOptions](./plugin-options.md#advanced-options) · [GestureManager](./manager.md#gesture-manager) · [包文档](../packages/presets.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/presets/src/dragSort.ts)

## createBoardPreset() {#create-board-preset}

在看板列内排序或跨列移动卡片。

- **导入** `one-touch/presets`、`@one-touch/presets`

- **类型**

  ```ts
  function createBoardPreset<
    T,
    const P extends readonly PluginRegistration[] = readonly [],
  >(
    options: BoardOptions<T>,
    ...settings: HookArguments<P, PanHooks<P>>
  ): GestureManager<readonly [ReturnType<typeof createPan>, ...P]> & {
    refresh: () => void
  }
  ```

- **参数**

  - `options` 列布局、预览渲染与提交函数。
  - `settings` 时钟、坐标映射、诊断回调、附加插件及其配置 `settings.options`。

- **详细信息**

  支持空列，滚动时可以刷新静止指针对应的目标。

- **示例**

  ```ts
  import { createBoardPreset } from 'one-touch/presets'
  const board = createBoardPreset({
    columns: [
      {
        id: 'todo',
        getRect: () => ({ x: 0, y: 0, width: 240, height: 300 }),
        getCards: () => [
          { item: 'draft', rect: { x: 0, y: 0, width: 240, height: 48 } },
        ],
      },
    ],
    preview: console.log,
    commit: console.log,
  })
  board.destroy()
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [GestureManager](./manager.md#gesture-manager) · [包文档](../packages/presets.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/presets/src/board.ts)

## BoardColumn {#board-column}

描述带有实时布局信息的看板列。

- **导入** `one-touch/presets`、`@one-touch/presets`

- **类型**

  ```ts
  interface BoardColumn<T> extends Pick<
    DropzoneOptions<T>,
    'getRect' | 'priority' | 'accept' | 'overlap'
  > {
    id: string
    getCards: () => readonly {
      item: T
      rect: Rect
    }[]
  }
  ```

- **详细信息**

  通过 `getCards` 读取卡片位置，可单独配置放置规则。

- **成员**

  - `id` 列标识。
  - `getCards` 读取当前卡片及其布局。

- **示例**

  ```ts
  import type { BoardColumn } from 'one-touch/presets'

  type MeasureCards = BoardColumn<string>['getCards']
  ```

- **相关链接**

  [DropzoneOptions](./sorting.md#dropzone-options) · [Rect](./math-rect.md#rect) · [包文档](../packages/presets.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/presets/src/board.ts)

## BoardPosition {#board-position}

表示卡片在看板列中的位置。

- **导入** `one-touch/presets`、`@one-touch/presets`

- **类型**

  ```ts
  interface BoardPosition {
    column: string
    index: number
  }
  ```

- **详细信息**

  使用列标识和从零开始的索引定位插入点。

- **成员**

  - `column` 所属列标识。
  - `index` 从零开始的插入位置。

- **示例**

  ```ts
  import type { BoardPosition } from 'one-touch/presets'

  const start: BoardPosition = { column: 'todo', index: 0 }
  ```

- **相关链接**

  [包文档](../packages/presets.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/presets/src/board.ts)

## BoardMove {#board-move}

描述拖动期间的临时看板状态。

- **导入** `one-touch/presets`、`@one-touch/presets`

- **类型**

  ```ts
  interface BoardMove<T> {
    item: T
    from: BoardPosition
    to: BoardPosition | null
    rect: Rect
  }
  ```

- **详细信息**

  宿主可根据来源、目标和矩形绘制卡片与插入标记。

- **成员**

  - `item` 拖动中的卡片。
  - `from` 初始位置。
  - `to` 预览目标位置。
  - `rect` 用于绘制拖动卡片的矩形。

- **示例**

  ```ts
  import type { BoardMove } from 'one-touch/presets'

  const destination = (move: BoardMove<string>) => move.to
  ```

- **相关链接**

  [BoardPosition](./presets-sort.md#board-position) · [Rect](./math-rect.md#rect) · [包文档](../packages/presets.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/presets/src/board.ts)
