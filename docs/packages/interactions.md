# @one-touch/interactions

Resize rectangles, calculate edge scrolling speed and manage drop targets.

## Exports

- **Functions** [`createResize`](../api/movement.md#create-resize), [`createEdgeVelocity`](../api/edge-scroll.md#create-edge-velocity), [`createDropzone`](../api/sorting.md#create-dropzone), [`createMove`](../api/movement.md#create-move), [`createRotate`](../api/movement.md#create-rotate), [`createSelection`](../api/selection.md#create-selection), [`createAlignment`](../api/selection.md#create-alignment), [`createSortable`](../api/sorting.md#create-sortable), [`createLasso`](../api/selection.md#create-lasso), [`createGroupTransform`](../api/movement.md#create-group-transform), [`createReorder`](../api/sorting.md#create-reorder), [`createPathDrag`](../api/movement.md#create-path-drag), [`createJoystick`](../api/controls.md#create-joystick), [`createRange`](../api/controls.md#create-range), [`createAutoScroll`](../api/edge-scroll.md#create-auto-scroll)
- **Types** [`ResizeEdges`](../api/movement.md#resize-edges), [`ResizeOptions`](../api/movement.md#resize-options), [`EdgeScrollOptions`](../api/edge-scroll.md#edge-scroll-options), [`DropEvent`](../api/sorting.md#drop-event), [`DropzoneOptions`](../api/sorting.md#dropzone-options), [`MoveOptions`](../api/movement.md#move-options), [`RotateOptions`](../api/movement.md#rotate-options), [`SelectionOptions`](../api/selection.md#selection-options), [`AlignmentOptions`](../api/selection.md#alignment-options), [`SortableOptions`](../api/sorting.md#sortable-options), [`JoystickOptions`](../api/controls.md#joystick-options), [`RangeOptions`](../api/controls.md#range-options)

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

## Resize constraints

Select one edge or two adjacent edges with `edges`. Moving the top or left edge keeps the opposite edge fixed. Pass the original rectangle and cumulative movement each time. Render position and size from `rect`. The `deltaRect` fields are relative to `initialRect`. Use one coordinate space throughout.

`minSize` and `maxSize` default to zero and infinity per dimension. The initial rectangle must fit inside `bounds`. Set `aspectRatio` to width divided by height. For a locked corner drag the larger movement after ratio conversion controls the size. That axis snaps to `grid.x` or `grid.y` before size and container limits apply. The other dimension follows the ratio. A zero step disables snapping. Conflicting limits throw a `RangeError`.

## Cross-container drops

Share one controller across targets for a drag. Supply live bounds with `getRect` and filter items or disable a target with `accept`. The highest `priority` wins, defaulting to 0. Later registrations win ties. Give nested children higher priority if they should win inside their parent.

| overlap          | Hit condition                                                    |
| ---------------- | ---------------------------------------------------------------- |
| `'pointer'`      | Pointer inside the target including its edges (default)          |
| `'center'`       | Dragged center inside the target                                 |
| `'intersection'` | Positive shared area                                             |
| `(0, 1]`         | Minimum fraction of the dragged area inside the target           |
| Function         | Receives `{ item, pointer, rect, target }` and returns a boolean |

```ts
import { createDropzone } from 'one-touch/interactions'

const zones = createDropzone<string>()
const unregister = zones.register({
  getRect: () => ({ x: 200, y: 0, width: 160, height: 300 }),
  overlap: 0.5,
  onDrop: ({ item }) => console.log(item),
})
zones.update(
  'card',
  { x: 220, y: 40 },
  { x: 180, y: 20, width: 80, height: 40 },
)
zones.drop()
unregister()
zones.destroy()
```

A switch calls the old target’s `onLeave` before the next `onEnter`. Matching updates call `onMove`. After scrolling call `refresh()` to measure targets again if the dragged rectangle stays fixed in the viewport. If it also moved, supply new geometry with `update`. Send the final coordinates before `drop()`, which checks the targets again and calls at most one `onDrop`. Clear highlights in `onDrop` for successful drops and in `onLeave` for cancellation or removal.

## Run the example

Run `pnpm run example:h5` from the repository root and open `/examples/h5/interactions.html` on the development server. Hold a row for 300 ms and drag to an edge to see [scrolling](dom.md) and [sorting](presets.md) continue with a stationary pointer. Drag the lower corner to resize or move the card between columns.

## Moving and rotating

`createMove(options?: MoveOptions)` takes the same initial rectangle and cumulative displacement on every update. Grid steps in `grid.x` and `grid.y` snap the top-left position relative to (0, 0). Zero or an omitted step disables snapping on that axis. Optional `bounds` must contain the starting rectangle and take precedence over the grid. Read `rect` for display and `deltaRect` for the actual change from `initialRect`. Dimensions stay fixed.

`createRotate(options: RotateOptions)` captures a fixed `center`. Call `rotate(previous, current, rawRotation = 0)` with consecutive points. `deltaRotation` is the shortest clockwise change in degrees, zero if either point is at the pivot. Pass the returned `rawRotation` into the next call to preserve complete turns. Render `rotation`, which snaps to the nearest equivalent `snapAngles` orientation within `snapTolerance` (0–180°, default 5°, inclusive). Omit the angles to disable snapping.

```ts
import { createMove, createRotate } from 'one-touch/interactions'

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
