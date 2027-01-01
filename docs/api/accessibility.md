---
outline: 2
pageClass: api-detail
---

# Keyboard & accessibility {#overview}

## KeyboardChange {#keyboard-change}

A handled key and its proposed or final result.

- **Import** `one-touch/accessibility`, `@one-touch/accessibility`

- **Type**

  ```ts
  interface KeyboardChange<T> {
    readonly phase: (typeof PHASE)[keyof typeof PHASE]
    readonly initial: T
    readonly value: T
  }
  ```

- **Members**

  - `phase` Stage of the active interaction.
  - `initial` Value captured on activation.
  - `value` Current value, restored on cancellation.

- **Example**

  ```ts
  import type { KeyboardChange } from 'one-touch/accessibility'

  const distance = (change: KeyboardChange<number>) =>
    change.value - change.initial
  ```

- **See also**

  [Package guide](../packages/accessibility.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/accessibility/src/types.ts)

## createAnnouncer() {#create-announcer}

Send localized changes to a host live region.

- **Import** `one-touch/accessibility`, `@one-touch/accessibility`

- **Type**

  ```ts
  function createAnnouncer(
    publish: (message: string) => void,
  ): (message: string) => boolean
  ```

- **Parameters**

  - `publish` — Host writer, including an empty string to clear.

- **Returns**

  A function suppressing consecutive duplicate messages.

- **Example**

  ```ts
  import { createAnnouncer } from 'one-touch/accessibility'
  const announce = createAnnouncer(console.log)
  announce('Moved to row 2') // true
  ```

- **See also**

  [Package guide](../packages/accessibility.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/accessibility/src/feedback.ts)

## createReducedMotion() {#create-reduced-motion}

Read the current motion preference for each transition.

- **Import** `one-touch/accessibility`, `@one-touch/accessibility`

- **Type**

  ```ts
  function createReducedMotion(
    prefersReducedMotion: () => boolean,
  ): (durationMs: number) => number
  ```

- **Parameters**

  - `prefersReducedMotion` — Host preference getter.

- **Returns**

  A duration mapper returning zero milliseconds when motion is reduced.

- **Example**

  ```ts
  import { createReducedMotion } from 'one-touch/accessibility'
  createReducedMotion(() => true)(200) // 0
  ```

- **See also**

  [Package guide](../packages/accessibility.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/accessibility/src/feedback.ts)

## createKeyboardDrag() {#create-keyboard-drag}

Edit a rectangle with arrow keys.

- **Import** `one-touch/accessibility`, `@one-touch/accessibility`

- **Type**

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

- **Parameters**

  - `step` — Positive local units per press.
  - `options` — Pointer-equivalent drag constraints.

- **Returns**

  A keyboard editor. Space or Enter toggles editing and Escape cancels. Steps smaller than the grid spacing accumulate. Movement beyond a position or size limit is discarded.

- **Example**

  ```ts
  import { createKeyboardDrag } from 'one-touch/accessibility'
  const edit = createKeyboardDrag(4)
  edit.handle('Enter', { x: 0, y: 0, width: 20, height: 20 })?.phase // 'start'
  ```

- **See also**

  [MoveOptions](./movement.md#move-options) · [KeyboardChange](./accessibility.md#keyboard-change) · [Rect](./math-rect.md#rect) · [Package guide](../packages/accessibility.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/accessibility/src/editor.ts)

## createKeyboardResize() {#create-keyboard-resize}

Edit a rectangle with arrow keys.

- **Import** `one-touch/accessibility`, `@one-touch/accessibility`

- **Type**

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

- **Parameters**

  - `step` — Positive local units per press.
  - `options` — Pointer-equivalent resize constraints.

- **Returns**

  A keyboard editor. Space or Enter toggles editing and Escape cancels. Steps smaller than the grid spacing accumulate. Movement beyond a position or size limit is discarded.

- **Example**

  ```ts
  import { createKeyboardResize } from 'one-touch/accessibility'
  const edit = createKeyboardResize(4, { edges: { right: true } })
  edit.handle('Enter', { x: 0, y: 0, width: 20, height: 20 })?.phase // 'start'
  ```

- **See also**

  [ResizeOptions](./movement.md#resize-options) · [KeyboardChange](./accessibility.md#keyboard-change) · [Rect](./math-rect.md#rect) · [Package guide](../packages/accessibility.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/accessibility/src/editor.ts)

## createKeyboardSort() {#create-keyboard-sort}

Preview insertion indices with arrows, Home and End.

- **Import** `one-touch/accessibility`, `@one-touch/accessibility`

- **Type**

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

- **Parameters**

  - `count` — List size.
  - `columns` — Grid columns, one for a vertical list.

- **Returns**

  An editor reporting original and destination indices.

- **Example**

  ```ts
  import { createKeyboardSort } from 'one-touch/accessibility'
  const sort = createKeyboardSort(3, 1)
  sort.handle(' ', 0)
  sort.handle('ArrowDown', 0)?.value // 1
  ```

- **See also**

  [KeyboardChange](./accessibility.md#keyboard-change) · [Package guide](../packages/accessibility.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/accessibility/src/editor.ts)

## createKeyboardNavigation() {#create-keyboard-navigation}

Navigate a row-major grid without wrapping.

- **Import** `one-touch/accessibility`, `@one-touch/accessibility`

- **Type**

  ```ts
  function createKeyboardNavigation(
    count: number,
    columns: number,
    disabled?: readonly number[],
  ): (index: number, key: string) => number | undefined
  ```

- **Parameters**

  - `count` — Number of slots.
  - `columns` — Slots per row, one for a vertical list.
  - `disabled` — Indices skipped by focus.

- **Returns**

  An index and key mapper. Returns undefined for unrelated keys and the current index at edges.

- **Example**

  ```ts
  import { createKeyboardNavigation } from 'one-touch/accessibility'
  createKeyboardNavigation(6, 3, [1])(0, 'ArrowRight') // 2
  ```

- **See also**

  [Package guide](../packages/accessibility.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/accessibility/src/navigation.ts)

## createFocusManager() {#create-focus-manager}

Track a single tab stop and request host focus after movement.

- **Import** `one-touch/accessibility`, `@one-touch/accessibility`

- **Type**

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

- **Parameters**

  - `count` — Number of items.
  - `columns` — Items per row.
  - `focus` — Host callback for changed targets.
  - `disabled` — Unavailable indices.

- **Returns**

  Roving tab index, focus synchronization and a key handler. Empty groups have no tab stop.

- **Example**

  ```ts
  import { createFocusManager } from 'one-touch/accessibility'
  const group = createFocusManager(3, 1, console.log)
  group.handle('ArrowDown') // logs 1
  ```

- **See also**

  [Package guide](../packages/accessibility.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/accessibility/src/navigation.ts)
