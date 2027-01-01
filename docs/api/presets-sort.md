---
outline: 2
pageClass: api-detail
---

# Sorting & boards {#overview}

## createDragSortPreset() {#create-drag-sort-preset}

Reorder uniform rows after a long press in list-local coordinates.

- **Import** `one-touch/presets`, `@one-touch/presets`

- **Type**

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

- **Parameters**

  - `options` — Row geometry, hold limits, preview and commit callbacks.
  - `settings` — Optional clock, point mapper, diagnostics, ordered plugins and their overrides in `settings.options`.

- **Returns**

  A manager that clears the preview on cancellation or release.

- **Example**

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

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [AdvancedOptions](./plugin-options.md#advanced-options) · [GestureManager](./manager.md#gesture-manager) · [Package guide](../packages/presets.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/presets/src/dragSort.ts)

## createBoardPreset() {#create-board-preset}

Sort cards in a column or transfer them between columns and empty destinations.

- **Import** `one-touch/presets`, `@one-touch/presets`

- **Type**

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

- **Parameters**

  - `options` — Measured columns, preview renderer and commit handler.
  - `settings` — Optional clock, point mapper, diagnostics, ordered plugins and their overrides in `settings.options`.

- **Returns**

  A pan manager with refresh for stationary drags during scrolling.

- **Example**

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

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [GestureManager](./manager.md#gesture-manager) · [Package guide](../packages/presets.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/presets/src/board.ts)

## BoardColumn {#board-column}

A measured column with live card geometry and optional drop policies.

- **Import** `one-touch/presets`, `@one-touch/presets`

- **Type**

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

- **Members**

  - `id` Unique column identifier.
  - `getCards` Cards in visual order, including the original source placeholder.

- **Example**

  ```ts
  import type { BoardColumn } from 'one-touch/presets'

  type MeasureCards = BoardColumn<string>['getCards']
  ```

- **See also**

  [DropzoneOptions](./sorting.md#dropzone-options) · [Rect](./math-rect.md#rect) · [Package guide](../packages/presets.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/presets/src/board.ts)

## BoardPosition {#board-position}

Zero-based position in a vertical board column.

- **Import** `one-touch/presets`, `@one-touch/presets`

- **Type**

  ```ts
  interface BoardPosition {
    column: string
    index: number
  }
  ```

- **Members**

  - `column` Stable column identifier.
  - `index` Insertion index after removing the source card.

- **Example**

  ```ts
  import type { BoardPosition } from 'one-touch/presets'

  const start: BoardPosition = { column: 'todo', index: 0 }
  ```

- **See also**

  [Package guide](../packages/presets.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/presets/src/board.ts)

## BoardMove {#board-move}

Temporary drag state for a host-rendered card and insertion marker.

- **Import** `one-touch/presets`, `@one-touch/presets`

- **Type**

  ```ts
  interface BoardMove<T> {
    item: T
    from: BoardPosition
    to: BoardPosition | null
    rect: Rect
  }
  ```

- **Members**

  - `item` Application payload captured on activation.
  - `from` Original position before any mutations.
  - `to` Candidate insertion point or null outside eligible columns.
  - `rect` Floating card rectangle in the input coordinate space.

- **Example**

  ```ts
  import type { BoardMove } from 'one-touch/presets'

  const destination = (move: BoardMove<string>) => move.to
  ```

- **See also**

  [BoardPosition](./presets-sort.md#board-position) · [Rect](./math-rect.md#rect) · [Package guide](../packages/presets.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/presets/src/board.ts)
