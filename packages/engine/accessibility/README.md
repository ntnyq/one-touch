<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/accessibility</h1>

<p align="center">Keyboard editing, focus, announcements and reduced motion.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/accessibility"><img src="https://img.shields.io/npm/v/@one-touch/accessibility.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/accessibility"><img src="https://img.shields.io/npm/dy/@one-touch/accessibility.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/accessibility">API Reference</a>
</p>

## Installation

```sh
pnpm add @one-touch/accessibility
```

## Exports

- **Functions** `createKeyboardDrag`, `createKeyboardResize`, `createKeyboardSort`, `createKeyboardNavigation`, `createFocusManager`, `createAnnouncer`, `createReducedMotion`
- **Types** `KeyboardChange`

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

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
