<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/interactions</h1>

<p align="center">Resize rectangles, calculate edge scrolling speed and manage drop targets.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/interactions"><img src="https://img.shields.io/npm/v/@one-touch/interactions.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/interactions"><img src="https://img.shields.io/npm/dy/@one-touch/interactions.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/interactions">API Reference</a>
</p>

## Installation

```sh
pnpm add @one-touch/interactions
```

## Usage

```ts
import { createResize } from '@one-touch/interactions'

const resize = createResize({ edges: { right: true } })
const start = { x: 0, y: 0, width: 100, height: 50 }
const { rect } = resize(start, { x: 20, y: 0 })
console.log(rect.width) // 120
```

Also available from `one-touch/interactions`. Pass the starting rectangle and cumulative movement to the function returned by `createResize`. Use `bounds` to constrain the rectangle and `grid` to snap its dimensions.

`createEdgeVelocity()(30, 200)` returns −200 units per second for a local position of 30 and a visible extent of 200.

Use `createDropzone` to track a drag and `register` to add targets. Call `update(item, pointer, rect)` during the drag, `drop()` on release, `cancel()` on interruption and `destroy()` on teardown.

## Moving and rotating

`createMove(options?: MoveOptions)` takes the same initial rectangle and cumulative displacement on every update. Grid steps in `grid.x` and `grid.y` snap the top-left position relative to (0, 0). Zero or an omitted step disables snapping on that axis. Optional `bounds` must contain the starting rectangle and take precedence over the grid. Read `rect` for display and `deltaRect` for the actual change from `initialRect`. Dimensions stay fixed.

`createRotate(options: RotateOptions)` captures a fixed `center`. Call `rotate(previous, current, rawRotation = 0)` with consecutive points. `deltaRotation` is the shortest clockwise change in degrees, zero if either point is at the pivot. Pass the returned `rawRotation` into the next call to preserve complete turns. Render `rotation`, which snaps to the nearest equivalent `snapAngles` orientation within `snapTolerance` (0–180°, default 5°, inclusive). Omit the angles to disable snapping.

```ts
import { createMove, createRotate } from '@one-touch/interactions'

const move = createMove({
  bounds: { x: 0, y: 0, width: 800, height: 600 },
  grid: { x: 10, y: 10 },
})
const start = { x: 20, y: 30, width: 100, height: 80 }
console.log(move(start, { x: 126, y: 83 }).rect) // { x: 150, y: 110, width: 100, height: 80 }

const rotate = createRotate({ center: { x: 0, y: 0 }, snapAngles: [90] })
const first = rotate({ x: 1, y: 0 }, { x: 0, y: 1 }, -3)
console.log(first.rawRotation, first.rotation) // 87, 90
const next = rotate({ x: 0, y: 1 }, { x: -1, y: 0 }, first.rawRotation)
console.log(next.rotation) // 177
```

## Selection, alignment and sorting

Pass rectangles in a shared coordinate system. Items may carry an ID or other fields. Selection and sorting retain item identity and leave the original list intact.

- `createSelection(options?: SelectionOptions)(start, end, items)` returns the normalized `rect` and `selected` items in input order. Default selection requires positive overlap. Set `contain: true` for full containment including edges.
- `createAlignment(options?: AlignmentOptions)(rect, targets)` compares edges and centers independently on each axis. Exclude the moving item from targets. The closest correction within `tolerance` wins (default 5 local units, finite and nonnegative). Earlier targets win ties. Render the returned `rect` and read the correction from `delta`. Each unsnapped coordinate in `guides` is `undefined`.
- `createSortable(options?: SortableOptions)(items, fromIndex, pointer)` takes a valid zero-based index and rectangles ordered top to bottom, or left to right with `horizontal: true`. The pointer inserts after each remaining center it reaches. The result includes `fromIndex`, final `toIndex` and reordered `items`.

```ts
import {
  createSelection,
  createAlignment,
  createSortable,
} from '@one-touch/interactions'

const a = { x: 0, y: 0, width: 10, height: 10 }
const b = { ...a, y: 12 }
const pointer = { x: 10, y: 17 }
console.log(createSelection()(pointer, a, [a, b]).selected.length) // 2
console.log(createAlignment()(a, [b]).guides.y) // 12
console.log(createSortable()([a, b], 0, pointer).toIndex) // 1
```

## Editing and controls

- `createLasso(vertices)(items)` selects rectangles whose centers fall inside or on the outline, in input order. `createGroupTransform(items, pivot)(center, scale, rotation)` maps the original rectangles to a new pivot with total positive scale and clockwise degrees. Draw with `matrix` and hit-test the axis-aligned `rects`.
- `createReorder()(items, fromIndex, pointer)` swaps the source with the first grid cell under the pointer. Gaps leave order unchanged. Read `items`, `fromIndex` and `toIndex` from the result.
- `createPathDrag(vertices)(pointer, grabOffset?)` subtracts the initial pointer-to-handle displacement (press minus handle position) before projecting onto the nearest segment of a nonempty path.
- `createJoystick({ radius, deadZone })(center, pointer)` returns `vector`, clockwise `angle` in degrees and `strength` from 0 to 1. In `JoystickOptions`, the inactive distance defaults to zero and must be less than the positive radius.
- `createRange({ min, max, step })` maps clamped track progress to one value or an ordered pair. `RangeOptions.step` defaults to zero for continuous adjustment. Steps start at min and progress 1 reaches max. Pass index 0 or 1 for a pair. Thumbs stop at each other.
- `createAutoScroll(options?)(viewport, pointer, deltaMs)` uses `EdgeScrollOptions` on both axes. Supply coordinates in one space and apply the returned scroll delta once per host frame. Pass null for zero movement and stop scheduling on release or cancellation. The separate DOM helper owns browser scheduling.

```ts
import { createRange, createAutoScroll } from '@one-touch/interactions'

const move = createRange({ min: 0, max: 100, step: 5 })
move([20, 80], 0.92, 0) // [80, 80]
const frame = { x: 10, y: 20, width: 200, height: 200 }
createAutoScroll()(frame, { x: 10, y: 120 }, 10) // { x: -8, y: 0 }
```

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
