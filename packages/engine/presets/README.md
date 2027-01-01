<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/presets</h1>

<p align="center">Gesture presets for image previews, carousels, canvases, drawers, sorting, split panes, boards and image cropping.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/presets"><img src="https://img.shields.io/npm/v/@one-touch/presets.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/presets"><img src="https://img.shields.io/npm/dy/@one-touch/presets.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/presets">API Reference</a>
</p>

## Installation

```sh
pnpm add @one-touch/presets @one-touch/plugin
```

## Usage

```ts
import { createCarouselPreset } from '@one-touch/presets'

const slides = createCarouselPreset({
  count: 3,
  width: 320,
  render: console.log,
})
slides.destroy()
```

Import from `@one-touch/presets`. Each factory returns an independent manager and accepts optional `{ clock, mapPoint, trace, lifecycleNow, onInput, plugins, options }` as its second argument. The host owns initial rendering, scroll policy and coordinate conversion. Call `cancel()` to roll back previews and unbind before `destroy()`.

- `createImagePreviewPreset({ bounds, maxScale, render })` tracks one-finger pans and pinch zoom across partial lifts. Return `left, top, width, height` in input coordinates from `bounds()`. Render `{ x, y, scale }` about the fitted center with scale between 1 and `maxScale`.
- `createCanvasPreset(render)` accumulates translation, scale and rotation across sessions. Feed local coordinates and apply the matrix with `context.setTransform(...matrix)`.
- `createCarouselPreset({ count, width, index, render })` steps horizontally from index 0 by default. `createDrawerPreset({ height, open, render })` opens upward from closed by default. Both call `render(position, settled)` with a fractional index or progress from 0 to 1. Move one third of a step or release at 0.5 px/ms in the same direction to switch. Cancellation restores the prior position.
- `createDragSortPreset({ count, rowHeight, getScrollTop, hold, preview, commit })` takes list-local coordinates for uniform rows and optional `longPressPan` settings in `hold`. After activation, `preview({ from, to, offset })` reports row indices and vertical travel. Release and cancellation clear the preview with `null`. Only a release on a different row calls `commit(from, to)`. For scrollable lists, use viewport-local coordinates and return the current vertical scroll offset from `getScrollTop`. Call `refresh()` after scrolling to update the target row even when the pointer stays still.
- `createSplitPanePreset({ size, axis, ratio, min, max, snapPoints, snapDistance, render })` allocates the leading pane’s share. Supply the usable span excluding the divider as `size` or measure it with a getter at each pan start. Movement defaults to the x axis and also supports `'y'`. The initial ratio defaults to 0.5 within a default range of 0 to 1. Optional snap points use the same units with a default snap distance of 0.03. `render(ratio, settled)` previews changes, saves the release ratio and restores the previous ratio on cancellation.
- `createBoardPreset({ columns, preview, commit })` reorders cards and moves them across columns, including empty ones. Each `BoardColumn<T>` supplies a unique `id`, `getRect()` and `getCards()` returning `{ item, rect }[]` in visual order. Configure destination eligibility with `accept`, `priority` and `overlap`. Keep the source placeholder and draw a floating card from `BoardMove<T>.rect`. A null `to` indicates no eligible destination. Call `refresh()` after scrolling. The manager calls `preview(null)` before `commit(item, from, to)` and commits only valid changes. A `BoardPosition` contains a `column` ID and zero-based `index`. The target index assumes the source has already been removed.
- `createImageCropPreset({ bounds, initial, handleSize, minSize, maxSize, aspectRatio, grid, render })` takes image bounds and an initial crop in one coordinate space. Drag inside to move or use any edge or corner to resize. Handles extend 12 units inward by default, capped at one third of each dimension. Set `handleSize` to 0 to allow movement only. Minimum dimensions default to 1. The initial crop must satisfy bounds, size and aspect constraints. `render(rect, settled)` previews or settles the selection and restores the previous crop on cancellation.

## Split pane, board and crop examples

Run `pnpm run example:h5` at the repository root and open `/examples/h5/presets.html` on the development server. The divider snaps to halves and thirds. Cross the vertical midpoint of a card to change the insertion index. The 3:2 image crop includes live preview and PNG download.

All three presets use one-pointer pans. Bind the divider, the entire board or the image surface respectively. Measure cards and columns in the same viewport coordinates. This crop example maps display coordinates to source pixels with `mapPoint`. Pass the settled rectangle to Canvas `drawImage` to extract the selected pixels.

```ts
import {
  createBoardPreset,
  createImageCropPreset,
  createSplitPanePreset,
} from '@one-touch/presets'

const split = createSplitPanePreset({
  size: 600,
  min: 0.2,
  max: 0.8,
  snapPoints: [1 / 3, 0.5, 2 / 3],
  render: console.log,
})

const board = createBoardPreset({
  columns: [
    {
      id: 'todo',
      getRect: () => ({ x: 0, y: 0, width: 160, height: 320 }),
      getCards: () => [
        { item: 'draft', rect: { x: 8, y: 8, width: 144, height: 48 } },
      ],
    },
    {
      id: 'done',
      getRect: () => ({ x: 180, y: 0, width: 160, height: 320 }),
      getCards: () => [],
    },
  ],
  preview: console.log,
  commit: console.log,
})

const crop = createImageCropPreset(
  {
    bounds: { x: 0, y: 0, width: 960, height: 500 },
    initial: { x: 240, y: 90, width: 480, height: 320 },
    aspectRatio: 1.5,
    render: console.log,
  },
  {
    mapPoint: ({ x, y }) => ({ x: (x - 20) * 2, y: (y - 40) * 2 }),
  },
)

split.destroy()
board.destroy()
crop.destroy()
```

## Plugin registration order

Pass `{ plugins: [observer] }` as the second argument. Pass overrides for additional plugins in the second argument’s `options` map. The first argument configures the preset itself. Canvas and image preview install `transform` first, drag sort installs `longPressPan`, and carousel, drawer, board, split pane and image crop install `pan`. The returned manager includes the appended events and extensions. Required providers and any installed optional providers must precede their consumers. Pass an inline tuple or preserve it with `as const`. TypeScript checks event names and generated callbacks across the tuple, including any preset plugins. The manager checks dynamic arrays and object identity before setup.

```ts
import { definePlugin } from '@one-touch/plugin'
import { createCarouselPreset } from '@one-touch/presets'

const observer = definePlugin({
  name: 'observer',
  requires: ['pan'],
  optional: ['tap'],
  events: [],
  setup({ getExtension, subscribe }) {
    const tap = getExtension('tap')
    subscribe('panEnd', frame => {
      console.log(frame.movement.x, tap?.hasPendingTap())
    })
    return {}
  },
})

const slides = createCarouselPreset(
  { count: 3, width: 320, render: console.log },
  { plugins: [observer] },
)
slides.destroy()
```

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
