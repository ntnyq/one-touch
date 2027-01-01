# @one-touch/accessibility

Keyboard editing, focus, announcements and reduced motion.

## Exports

- **Functions** [`createKeyboardDrag`](../api/accessibility.md#create-keyboard-drag), [`createKeyboardResize`](../api/accessibility.md#create-keyboard-resize), [`createKeyboardSort`](../api/accessibility.md#create-keyboard-sort), [`createKeyboardNavigation`](../api/accessibility.md#create-keyboard-navigation), [`createFocusManager`](../api/accessibility.md#create-focus-manager), [`createAnnouncer`](../api/accessibility.md#create-announcer), [`createReducedMotion`](../api/accessibility.md#create-reduced-motion)
- **Types** [`KeyboardChange`](../api/accessibility.md#keyboard-change)

## Usage

The same API is available from `one-touch/accessibility`.

### Keyboard editing

Use one editor per control. `createKeyboardDrag(step, options?)` and `createKeyboardResize(step, options)` reuse the movement and resize constraints from `@one-touch/interactions`. Supply a positive step in local units and select the resize edges. Steps smaller than the grid spacing accumulate. Movement beyond a position or size limit is discarded. `createKeyboardSort(count, columns)` reports the source and final insertion indices in row-major order. Use one column for a vertical list.

Call `handle(key, input, repeat?)` with a rectangle or sort index. Space or Enter captures the input. Arrows preview changes. Space or Enter again commits. Escape or `cancel()` restores the original value. Each handled action returns a `KeyboardChange` with `initial`, `value` and `phase` (`start`, `preview`, `commit`, `cancel`). Ignore undefined results. Apply previews visually and persist only on commit.

### Focus and feedback

- `createKeyboardNavigation(count, columns, disabled?)(index, key)` moves along rows or columns without wrapping, skipping disabled indices. Home and End select the first and last enabled items. At an edge the index stays fixed. Unrelated keys return undefined.
- `createFocusManager(count, columns, focus, disabled?)` keeps one tab stop. Render `tabIndex(i)`, call `sync(i)` on native focus, and route navigation keys to `handle(key)`. The host callback focuses the new item. `index` is −1 when none is available. Recreate the manager when the layout or disabled list changes.
- `createAnnouncer(publish)` sends localized text to a host live region, skipping consecutive duplicates. Send an empty string to clear it. `createReducedMotion(readPreference)` checks the host setting on each call and returns zero or the supplied duration in ms. Apply the final state directly for zero duration.

For browsers, use `bindKeyboard` from `one-touch/dom` on a named, focusable control. Keep Tab and native activation available. Cancel on blur and detach listeners on unmount.

```ts
import { createKeyboardSort, createAnnouncer } from '@one-touch/accessibility'

const sort = createKeyboardSort(4, 1)
const announce = createAnnouncer(console.log)
sort.handle(' ', 0)
sort.handle('ArrowDown', 0)
const result = sort.handle('Enter', 0)
if (result?.phase === 'commit') announce(String(result.value + 1)) // 2
```

### Browser binding

Use a named, focusable drag handle and an existing `role="status"` region. Blur restores the starting position. Run the returned cleanup on unmount.

```ts
import {
  createAnnouncer,
  createKeyboardDrag,
  createReducedMotion,
} from 'one-touch/accessibility'
import { bindKeyboard } from 'one-touch/dom'
import type { Rect } from 'one-touch/math'

export function bindHandle(
  handle: HTMLElement,
  status: HTMLElement,
  initial: Rect,
) {
  const drag = createKeyboardDrag(5)
  const announce = createAnnouncer(message => {
    status.textContent = message
  })
  const query = window.matchMedia('(prefers-reduced-motion: reduce)')
  const duration = createReducedMotion(() => query.matches)
  let saved = initial

  function render(rect: Rect) {
    handle.style.transition = `transform ${duration(100)}ms`
    handle.style.transform = `translate(${rect.x}px, ${rect.y}px)`
    announce(`X ${rect.x}, Y ${rect.y}`)
  }

  const detach = bindKeyboard(handle, (key, repeat) => {
    const change = drag.handle(key, saved, repeat)
    if (!change) return false
    if (change.phase === 'commit') saved = change.value
    render(change.value)
    return true
  })

  function cancel() {
    if (drag.cancel()) render(saved)
  }

  handle.addEventListener('blur', cancel)
  return () => {
    detach()
    handle.removeEventListener('blur', cancel)
    cancel()
  }
}
```
