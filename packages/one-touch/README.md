<p align="center"><img src="./logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">OneTouch</h1>

<p align="center">Type-safe multi-touch gestures for the web and mini programs.</p>

<p align="center">
  <a href="https://github.com/ntnyq/one-touch/actions"><img src="https://github.com/ntnyq/one-touch/workflows/CI/badge.svg" alt="CI"></a>
  <a href="https://www.npmjs.com/package/one-touch"><img src="https://img.shields.io/npm/v/one-touch.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/one-touch"><img src="https://img.shields.io/npm/dy/one-touch.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/guide/playground">Playground</a>
</p>

Use `createReanimatedAdapter` from `one-touch/react-native-reanimated` for UI-thread pan, pinch and rotation. [React Native Reanimated](https://one-touch.ntnyq.dev/packages/react-native-reanimated)

## Installation

```sh
pnpm add one-touch
```

Install React 18 or 19 for `one-touch/react`, or Vue 3.3 or later in the 3.x series for `one-touch/vue`.

Import `definePlugin` and `event` from `one-touch/plugin`. With `events: { increment: event<number>() }`, `createGesture({ plugins: [counter] })` infers the numeric `onIncrement` payload, the settings from `counter.defaults` and the extension returned by setup.

With an explicit `createTap()` registration, set matching limits in `options.tap.doubleTap`. Built-in presets keep the top-level `doubleTap` shortcut. Both accept `updateOptions({ tap: { doubleTap: { distance: 16 } } })` to change the distance while preserving the interval.

## Usage

Set `touchAction: 'compute'` to derive scrolling and zoom from enabled recognizers. Use `only: ['pan']` and `pan: { axis: 'x' }` to keep vertical scrolling and viewport pinch zoom. Omit `touchAction` to preserve existing CSS. Explicit CSS values take precedence.

Call `mount(element)` to display horizontal drag distance. The browser handles vertical scrolling. Call the returned function on unmount.

```ts
import { createGesture } from 'one-touch'
import { bindGesture } from 'one-touch/dom'

export function mount(surface: HTMLElement) {
  const gesture = createGesture({
    pan: { axis: 'x' },
    onPan: ({ movement }) => {
      surface.textContent = `Δx = ${movement.x}px`
    },
  })
  const unbind = bindGesture(surface, gesture, { touchAction: 'pan-y' })
  return () => {
    try {
      unbind()
    } finally {
      gesture.destroy()
    }
  }
}
```

## Entry Points

| Entry                                                                       | Purpose                                                     |
| --------------------------------------------------------------------------- | ----------------------------------------------------------- |
| [`one-touch`](https://one-touch.ntnyq.dev/packages/one-touch)               | Preset gestures                                             |
| [`one-touch/dom`](https://one-touch.ntnyq.dev/packages/dom)                 | Bind gestures to DOM elements and control native scrolling. |
| [`one-touch/miniprogram`](https://one-touch.ntnyq.dev/packages/miniprogram) | Handle touch events in mini programs and mini games.        |
| [`one-touch/react`](https://one-touch.ntnyq.dev/packages/react)             | Manage gesture sessions in React components with Hooks.     |
| [`one-touch/vue`](https://one-touch.ntnyq.dev/packages/vue)                 | Bind gestures in Vue with composables or a directive.       |
| [`one-touch/recognizers`](https://one-touch.ntnyq.dev/packages/recognizers) | Use preset gestures or select individual recognizers.       |
| [`one-touch/manager`](https://one-touch.ntnyq.dev/packages/manager)         | Register recognizers and coordinate competing gestures.     |

[All entry points and exports](https://one-touch.ntnyq.dev/guide/api)

Treat input frames as read-only. Use `updateOptions()` to merge one level of recognizer settings. Unbind before attaching the same instance to the same target again.

Import `createMultiFingerTap`, `createMultiFingerLongPress` and `createMultiFingerPan` from `one-touch/recognizers` and register them in `plugins`. All three default to two contacts. Pass `{ pointers: 3 }` to recognize three-finger taps, long presses and pans. `onMultiFingerLongPress` receives the latest frame once, 500 ms after all contacts arrive by default.

## Swipe filters and optional gestures

Import `createEdgePan`, `createFlick`, `createForcePress`, `createMultiFingerMultiTap`, `createPanHold` from `one-touch/recognizers` and register them in `plugins`. The default preset keeps its nine plugins.

`swipe.direction` accepts `left`, `right`, `up` or `down`. Omit it to allow all directions. `axis` accepts `auto` (default), `x` or `y`. At release the dominant axis follows total displacement, with horizontal winning ties. `maxAngle` limits deviation from that axis to 0–45 degrees (default 45). All filters must match. `minDuration` defaults to 0 ms and cannot exceed `maxDuration`. Actual duration must be positive.

`twoFingerTap` and `multiFinger*` accept `maxPressInterval` between first and last press. Two-finger taps, multi-finger taps, repeated group taps and multi-finger swipes also accept `maxReleaseInterval` between first and last lift. Both limits are inclusive milliseconds and default to `Infinity`.

## Browser input policy

`pointerTypes` filters devices on press, e.g. `['touch', 'pen']`. Omit for all devices or pass an empty array to disable contact input. Touch Events count as `touch`. `preventClick: true` requires a manager with `pan` and intercepts the next pointer click in capture after `panEnd`. A new press clears the guard. Keyboard clicks remain available. `preventContextMenu: true` prevents the default menu on the surface. Both flags default to false. Pass `signal` to detach with `AbortController.abort()`. An already aborted signal skips installation.

## Pan, tap and swipe options

- `pan.threshold` defaults to 8 units of radial travel. With `[x, y]`, the absolute dominant component must reach its corresponding threshold. Horizontal wins ties. `doubleTapPan.threshold` supports both forms.
- `pan.axisAngle` limits deviation at the initial axis decision to 0–45 degrees (default 45). Excess deviation rejects the drag for this session. `activationDelay` defaults to 0 ms. Activation requires a qualifying move at or after the delay.
- `pan.maxPointers` defaults to 1 and must be a positive safe integer. When additional fingers are allowed, the first finger supplies the center and motion. Exceeding the limit or lifting the first finger while others remain cancels an active drag.
- `pan.resumeAfterMultiTouch` defaults to `false`. Enable it to start a new drag segment when one finger remains after multi-touch interrupted the drag. Displacement, velocity, axis and activation delay restart at the surviving position. The next qualifying move emits `panStart` followed by `pan`. If `maxPointers` allows the original primary finger to keep dragging, its baseline stays unchanged. Also set top-level `pointerCancel: 'contact'` to resume after cancellation.
- `pan.filterTaps` defaults to false. Enable it to require travel strictly beyond the shared `tap.tolerance` (10 without shared tap state). `pan.velocityWindow` controls only pan release smoothing (60 ms by default, 0 disables smoothing). Both time settings require finite nonnegative values.
- `tap.minDuration` is inclusive, defaults to 0 ms and cannot exceed `maxDuration`. It also applies to `multiTap`, the first tap of `doubleTapPan`, `twoFingerTap`, `multiFingerTap` and `multiFingerMultiTap`. Each tap is timed separately from first press to final release.
- `swipe.velocityMode` compares average speed by default (`'average'`). Choose `'release'` to compare release speed. Direction still follows cumulative travel. Both velocity fields remain available.

## Input filtering and boundary cancellation

`buttons` accepts a mouse button mask from 0 to 31. Primary is 1 (default), secondary 2, middle 4, back 8 and forward 16. Use 3 for either primary or secondary, or 0 to exclude mice. Use `preventContextMenu: true` for secondary-button drags to keep the browser menu from interrupting them. A move with no allowed button held cancels the session.

The binding applies `pointerCancel` when a pen moves with `buttons: 0` after reporting a pressed button, or emits `pointerout` with `buttons: 0` and no `relatedTarget`. Crossing between elements or consistently reporting zero buttons on moves does not trigger this check.

Pressing a descendant preserves its native click and pointer capture. The binding tracks active pointers in the window capture phase even when a child stops propagation. Before an uncaptured pointer enters an iframe, the binding requests capture and cancels the session if capture fails. The binding cancels active mouse, pen and touch sessions on window blur, on `pagehide` or when `visibilitychange` reports a hidden document. It remains bound when the page returns.

`ignore` accepts a CSS selector such as `'button, input'` or a predicate receiving the native event. Selectors follow the event path up to, but excluding, the bound element, including visible descendants in open shadow roots. It skips presses on matching descendants and their children or when the predicate returns `true`. The check runs once per press. Later moves, releases and cancellations from ignored contacts are skipped. `cancelOnLeave` defaults to false. Enable it to cancel the entire session, including pending holds, when a tracked contact moves or lifts outside the target's `getBoundingClientRect()`. Edges are inclusive. The check uses client coordinates before mapping.

## Zoom, rotation and snapping

`createTransformMapper(options?)` accepts `TransformMappingOptions`. Pass cumulative `onTransform` samples to the returned function to obtain display `scale`, `rotation` and `origin`. The original event and matrix stay unchanged.

- Scale uses `scale ** scaleSensitivity`. Rotation uses `rotation * rotationSensitivity`. Both sensitivities are finite nonnegative numbers, defaulting to 1. Zero fixes scale at 1 or rotation at 0 respectively.
- `snapAngles` defaults to an empty array. The nearest orientation repeats every 360 degrees, preserving completed turns. The first listed angle wins ties. `snapTolerance` accepts 0–180 degrees inclusive and defaults to 5.
- `origin` follows the contact center unless given a fixed `{ x, y }`. Convert coordinates to offsets from the fitted content center before calling `view.zoom(scale, { pivot, delta })`. Use `view.zoom(scale, { delta })` to zoom around the viewport center.

```ts
import { createTransformMapper } from 'one-touch/physics'

const map = createTransformMapper({
  scaleSensitivity: 0.5,
  snapAngles: [0, 90, 180, 270],
})
const display = map({ scale: 4, rotation: 448, center: { x: 20, y: 10 } })
console.log(display.scale, display.rotation) // 2, 450
```

## Hold zoom and multi-finger transforms

Register `createLongPressZoom` and `createMultiFingerTransform` from `one-touch/recognizers` in `plugins` as needed. React Native components can import `useNativeGesture` from `one-touch/react-native` or use `createNativeTouchHandlers` with an existing session.

## Frameworks and debugging

Import `OneTouchDirective` from `one-touch/angular` and add it to the component imports to use `<button [oneTouch]="options" (oneTouchTap)="onTap($event)">` in templates.

In Angular 20–22, import `injectGesture` or `injectPluginGesture` from `one-touch/angular`. Both bind the component or directive host after browser rendering and detach on destruction.

Use `createGesture` or `createPluginGesture` from `one-touch/solid` and `gesture` or `pluginGesture` from `one-touch/svelte`. Inspect live contacts and decisions with `createLiveDebugger` from `one-touch/devtools`.

## Interaction helpers

Resize rectangles, calculate edge scrolling speed and manage drop targets.

```ts
import { createResize } from 'one-touch/interactions'

const resize = createResize({ edges: { right: true } })
const start = { x: 0, y: 0, width: 100, height: 50 }
const { rect } = resize(start, { x: 20, y: 0 })
console.log(rect.width) // 120
```

Pass the starting rectangle and cumulative movement to the function returned by `createResize`. Use `bounds` to constrain the rectangle and `grid` to snap its dimensions.

`createEdgeVelocity()(30, 200)` returns −200 units per second for a local position of 30 and a visible extent of 200.

Use `createDropzone` to track a drag and `register` to add targets. Call `update(item, pointer, rect)` during the drag, `drop()` on release, `cancel()` on interruption and `destroy()` on teardown.

## Interaction presets

Import from `one-touch/presets`. Each factory returns an independent manager and accepts optional `{ clock, mapPoint, trace, lifecycleNow, onInput, plugins, options }` as its second argument. The host owns initial rendering, scroll policy and coordinate conversion. Call `cancel()` to roll back previews and unbind before `destroy()`.

- `createImagePreviewPreset({ bounds, maxScale, render })` tracks one-finger pans and pinch zoom across partial lifts. Return `left, top, width, height` in input coordinates from `bounds()`. Render `{ x, y, scale }` about the fitted center with scale between 1 and `maxScale`.
- `createCanvasPreset(render)` accumulates translation, scale and rotation across sessions. Feed local coordinates and apply the matrix with `context.setTransform(...matrix)`.
- `createCarouselPreset({ count, width, index, render })` steps horizontally from index 0 by default. `createDrawerPreset({ height, open, render })` opens upward from closed by default. Both call `render(position, settled)` with a fractional index or progress from 0 to 1. Move one third of a step or release at 0.5 px/ms in the same direction to switch. Cancellation restores the prior position.
- `createDragSortPreset({ count, rowHeight, getScrollTop, hold, preview, commit })` takes list-local coordinates for uniform rows and optional `longPressPan` settings in `hold`. After activation, `preview({ from, to, offset })` reports row indices and vertical travel. Release and cancellation clear the preview with `null`. Only a release on a different row calls `commit(from, to)`. For scrollable lists, use viewport-local coordinates and return the current vertical scroll offset from `getScrollTop`. Call `refresh()` after scrolling to update the target row even when the pointer stays still.
- `createSplitPanePreset({ size, axis, ratio, min, max, snapPoints, snapDistance, render })` allocates the leading pane’s share. Supply the usable span excluding the divider as `size` or measure it with a getter at each pan start. Movement defaults to the x axis and also supports `'y'`. The initial ratio defaults to 0.5 within a default range of 0 to 1. Optional snap points use the same units with a default snap distance of 0.03. `render(ratio, settled)` previews changes, saves the release ratio and restores the previous ratio on cancellation.
- `createBoardPreset({ columns, preview, commit })` reorders cards and moves them across columns, including empty ones. Each `BoardColumn<T>` supplies a unique `id`, `getRect()` and `getCards()` returning `{ item, rect }[]` in visual order. Configure destination eligibility with `accept`, `priority` and `overlap`. Keep the source placeholder and draw a floating card from `BoardMove<T>.rect`. A null `to` indicates no eligible destination. Call `refresh()` after scrolling. The manager calls `preview(null)` before `commit(item, from, to)` and commits only valid changes. A `BoardPosition` contains a `column` ID and zero-based `index`. The target index assumes the source has already been removed.
- `createImageCropPreset({ bounds, initial, handleSize, minSize, maxSize, aspectRatio, grid, render })` takes image bounds and an initial crop in one coordinate space. Drag inside to move or use any edge or corner to resize. Handles extend 12 units inward by default, capped at one third of each dimension. Set `handleSize` to 0 to allow movement only. Minimum dimensions default to 1. The initial crop must satisfy bounds, size and aspect constraints. `render(rect, settled)` previews or settles the selection and restores the previous crop on cancellation.

```ts
import { createGestureProfiler } from 'one-touch/devtools'
import { createCarouselPreset } from 'one-touch/presets'

const profile = createGestureProfiler({ now: Date.now })
const carousel = createCarouselPreset(
  { count: 3, width: 320, render: console.log },
  { trace: profile.trace, onInput: profile.onInput },
)
profile.start()
carousel.feed({
  type: 'start',
  timeStamp: 0,
  points: [{ id: 1, x: 100, y: 20 }],
  changedPoints: [],
})
carousel.cancel()
console.log(profile.stop().metrics)
carousel.destroy()
```

Import `createAutoScroll` from `one-touch/dom` and pass client coordinates to `update`. Import `Rect`, `containsPoint` and `getIntersectionArea` from `one-touch/math`.

## Single-contact strokes

Register `createCircle()` and `createPathGesture({ template })` from `one-touch/recognizers` and handle single-contact release with `onCircle` and `onPathGesture`.

## Keyboard controls

Import `bindKeyboard(target, handle)` from `one-touch/dom` to give a focusable control a keyboard alternative to dragging. The handler receives `key` and `repeat`. Return `true` to prevent the default action. Call the returned cleanup on unmount.

## Plugin input

`enabled` defaults to `true` and accepts an initial boolean or a first-frame predicate. The manager evaluates `enabled(frame, options)` before `apply(frame, options)` and keeps the decision for the session. Plugins can implement `onStart`, `onMove`, `onEnd` and `onCancel` individually. Optional `onFrame` runs after the phase hook and also receives added contacts and partial releases.

## Plugin cleanup

Register cleanup functions synchronously during `setup`. Each reset runs the returned `reset()` hook followed by `onReset(fn)` callbacks in registration order. Teardown runs `destroy()` followed by `onDispose(fn)` callbacks once each in reverse registration order. Direct destruction skips reset, so register cleanup for both phases when needed.

## Geometry, editing and inertia

Use `invertMatrix` and `transformPoint` from `one-touch/math` to convert a pointer to scene coordinates. Import `createMove` and `createRotate` from `one-touch/interactions` to move a rectangle or rotate around a pivot. On release, use `getDecayTarget` from `one-touch/physics` to predict free travel and `createInertia` to sample motion with bounds and snap points.

## Plugin dependencies and subscriptions

Declare required providers in `requires` and optional providers in `optional` on `definePlugin`. Install the same plugin objects before the consumer so TypeScript can infer the result of `getExtension(name)` and the payload of `subscribe(event, listener)`. Custom string references use `GestureExtensionMap` for extensions and `GesturePluginMap` or a matching registered event name for events.

When an optional provider is absent, `getExtension(name)` returns `undefined` and `subscribe(event, listener)` returns an idempotent no-op. Every installed dependency must precede its consumer. For inline `plugins` arrays, `createManager` infers the tuple and checks dependency order, missing requirements, duplicate registrations and event or callback name conflicts. Use `as const` to preserve order in a separate variable. The manager checks dynamic arrays and object identity at runtime.

Import `validatePlugins` and the `PluginDiagnostic` type from `one-touch/manager` to check a dynamic list before installation. `validatePlugins(plugins, rules?)` returns an empty array on success. Use the [diagnostic codes](https://one-touch.ntnyq.dev/develop/plugin-api#registration-diagnostics), zero-based indices and dependency paths to locate failures without running `resolveOptions` or `setup`.

Import the `PluginDependency` type from `one-touch/plugin` to annotate a dependency.

`createTap()` exposes `manager.extensions.tap.hasPendingTap()` while a tap awaits double-tap matching. `createLongPress()` exposes `manager.extensions.longPress.isPending()` to check for a scheduled hold. Reading state alone starts no timers. Either an internal subscription or an application listener can request timed recognition.

Use `createMultiTap()` alone or register `[createLongPress(), createMultiTap()]` in that order. The multi-tap recognizer subscribes to `longPress`, so a recognized hold clears the tap count even without an application `onLongPress` listener.

## Animation playback

`one-touch/animation`

`createTimeline`, `delay`, `sequence`, `repeat`, `parallel`, `createAnimationController`, `animate`, `Timeline`, `FrameScheduler`, `AnimationOptions`, `PlaybackOptions`, `AnimationSample`

Use `animate(sample, options)` to play a motion immediately.

```ts
import {
  animate,
  createAnimationController,
  createTimeline,
  delay,
  parallel,
  repeat,
  sequence,
} from 'one-touch/animation'
import { createSpring, createTween } from 'one-touch/physics'

const slide = animate(createSpring(0, 100), {
  onUpdate: ({ value }) => console.log(value),
})
slide.pause()
slide.resume()

const fade = createTimeline(createTween(0, 1, { duration: 200 }), ({ value }) =>
  console.log(value),
)
const group = sequence(delay(100), parallel(fade, delay(300)))
const player = createAnimationController(repeat(group, 2))
player.play()

function dispose() {
  slide.cancel()
  player.cancel()
}
```

## Geometry constraints

`one-touch/constraints`

`composeConstraints`, `restrictSize`, `snapToGrid`, `snapToAnchors`, `snapToGuides`, `snapToAngles`, `restrictBounds`, `restrictAxis`, `restrictLine`, `restrictCircle`, `restrictCircumference`, `restrictPath`, `restrictPolygon`, `Constraint`, `Axis`, `Size`, `SizeOptions`

A `Constraint<T>` maps a value to the same type. `composeConstraints(...constraints)` applies them from left to right. With no arguments it preserves the input. Put hard bounds last so snapping cannot move the point outside the allowed area.

```ts
import {
  composeConstraints,
  restrictAxis,
  restrictBounds,
  snapToGrid,
} from 'one-touch/constraints'

const constrain = composeConstraints(
  restrictAxis('x', { x: 0, y: 12 }),
  snapToGrid({ x: 10 }),
  restrictBounds({ x: 0, y: 0, width: 95, height: 40 }),
)
constrain({ x: 98, y: 22 }) // { x: 95, y: 12 }
```

## Working with strokes and lists

Use `getPathLength`, `getPathBounds`, `getPathDirection`, `isClosedPath` and `getSignedArea` from `one-touch/path` to measure a stroke. Query positions with `getClosestPoint` and `getPointAtLength`. For drawing, apply `resamplePath`, `simplifyPath` and `smoothPath` in that order.

Import `createSelection`, `createAlignment` and `createSortable` from `one-touch/interactions` for marquee selection, guide snapping and list insertion. Sample `createTween` and `createSpring2D` from `one-touch/physics` with elapsed milliseconds.

## Plugin registration order

The default preset takes built-in settings such as `pan` at the top level. Only additional plugins belong in `options`, for example `{ plugins: [edge], pan: { threshold: 8 }, options: { edge: { width: 32 } } }`.

Default dispatch order is `tap`, `longPress`, `pan`, `swipe`, `pinch`, `rotate`, `twoFingerPan`, `transform`, `multiTouch`. Pass `only` to select a subset or `[]` to skip all built-ins. Additional `plugins` always follow in declaration order. Duplicate or unknown names, non-array values and settings for excluded recognizers throw. The `tap` recognizer emits `singleTap` and `doubleTap`. Select `tap` and use the top-level `doubleTap` option to configure pair matching.

`createGesture`, `createBasicGesture` and `createDefaultPlugins` check `options.plugins` after the selected built-ins. Use `createManager` for a fully explicit tuple. Required providers and any installed optional providers must precede their consumers. Pass an inline tuple or preserve it with `as const`. TypeScript checks event names and generated callbacks across the tuple, including any preset plugins. The manager checks dynamic arrays and object identity before setup.

React, Vue, Angular, Solid and React Native bindings and directly invoked Svelte actions expose `gesture`. The plugin tuple determines event names and payloads for `gesture.subscribe(name, listener)` and `gesture.once(name, listener)`. Both return an unsubscribe function. Read current extensions by plugin name, for example `gesture.extensions.tap?.hasPendingTap()`.

Subscriptions can start before mount and survive manager replacement. `once` removes its listener before the first call. Unmount clears subscriptions. Extension entries are `undefined` before mount, while their plugin is absent and after unmount. Read them again after a successful rebuild. If plugin installation fails, the binding rethrows the original error. While the component stays mounted, the previous manager retains its contacts, callbacks, subscriptions and timer deadlines.

## one-touch/spatial

Query rectangles by point, area or distance.

- **Functions** `createSpatialIndex`
- **Types** `SpatialIndex`

`createSpatialIndex<Id = string>(cellSize = 64)` returns a `SpatialIndex<Id>`. Use a positive finite spacing near the typical object size. Pass finite coordinates and nonnegative widths and heights in one coordinate space. Point and rectangle queries use the grid, with a full scan for oversized query regions or unsafe cell indices.

`insert(id, rect)` copies the bounds. `update(id, rect)` replaces them without changing insertion order. Duplicate inserts and updates of unknown keys throw. `remove(id)` returns a boolean. Read `size` for the count or call `clear()` to empty the index.

`queryPoint(point)` includes edges. `queryRect(rect)` requires positive overlap area. Both return each matching ID once in insertion order.

`nearest(point, radius = Infinity)` measures Euclidean distance from the query point to the closest point on each candidate rectangle. The radius must be nonnegative and includes its boundary. A containing rectangle has distance zero. The earliest insertion wins ties. A miss returns `undefined`.

Even without a radius, `nearest` searches occupied columns and rows outward from the query point, skipping empty gaps. Each closer match narrows the search. A rectangle spanning multiple cells is measured once. Rectangles covering too many cells or using unsafe cell indices are checked separately on every query.

```ts
import { createSpatialIndex } from 'one-touch/spatial'

const index = createSpatialIndex()
const card = { x: 0, y: 0, width: 40, height: 20 }
index.insert('card', card)
index.queryPoint({ x: 40, y: 10 }) // ['card']
index.update('card', { ...card, x: 80 })
index.queryRect(card) // []
index.nearest({ x: 0, y: 0 }) // 'card'
index.nearest({ x: 75, y: 0 }, 5) // 'card'
index.remove('card') // true
```

## one-touch/ink

Generate, hit-test and replay pressure-sensitive strokes.

- **Functions** `createStroke`, `getStrokeOutline`, `hitTestStroke`, `replayStroke`
- **Types** `InkSample`, `StrokePoint`, `BrushOptions`

`createStroke(samples, options?)` converts `InkSample[]` into `StrokePoint[]` with finite local coordinates `x`, `y`, a nondecreasing millisecond timestamp `time` and a diameter `width`. Input `pressure` ranges from 0 to 1 and defaults to 0.5. Empty input produces an empty array.

`BrushOptions` defaults to `{ minWidth: 1, maxWidth: 6, speedScale: 1, taper: 0, smooth: true }`. Smoothing uses a triangular filter that preserves endpoints. Width interpolates between ordered nonnegative limits using `pressure / (1 + speed / speedScale)`. Speed uses scene units/ms and is zero for the first sample and equal timestamps. Use a positive speed scale. A positive taper fades both ends to zero over that distance, except for stationary dots. Sparse segments gain interpolated samples at the taper boundaries. All numeric settings must be finite.

Close the polygon returned by `getStrokeOutline(stroke)` and use a nonzero fill so crossings stay filled. Caps and joins approximate circular arcs with line segments. Consecutive coincident samples use the widest diameter. `hitTestStroke(stroke, center, radius = 0)` checks the same fill and boundary against a circular eraser with a nonnegative radius. `replayStroke(stroke, elapsed)` takes nonnegative milliseconds from the first sample, includes simultaneous points and interpolates position and width between samples.

```ts
import {
  createStroke,
  getStrokeOutline,
  hitTestStroke,
  replayStroke,
} from 'one-touch/ink'

const stroke = createStroke([
  { x: 0, y: 0, time: 100, pressure: 0.4 },
  { x: 10, y: 0, time: 120, pressure: 1 },
])
const frame = replayStroke(stroke, 10)
getStrokeOutline(frame)
hitTestStroke(stroke, { x: 5, y: 0 }, 2) // true
```

## one-touch/scroll

Distribute nested scroll deltas and inertia.

- **Functions** `createScroll`, `scrollBy`, `createScrollInertia`
- **Types** `ScrollState`, `ScrollResult`

`createScroll(content, viewport, offset = 0)` creates a single-axis `ScrollState` with `max = Math.max(0, content - viewport)` and an offset clamped to [0, max]. Use finite, nonnegative lengths. For two axes, maintain two chains.

`scrollBy(states, delta)` consumes a signed increment from inner to outer, with positive values moving toward the end. The returned `ScrollResult` contains new `states`, unconsumed `remaining` and the next eligible `activeIndex` in that direction (−1 for zero delta or no capacity). Feed the returned states into the next drag step.

`createScrollInertia(states, velocity, options?)` snapshots release positions. Velocity uses layout units/ms. The physics `DecayOptions` accept positive finite `friction` (0.005 per ms) and `restSpeed` (0.01 units/ms). Call the sampler with nonnegative elapsed milliseconds since release. It distributes cumulative travel across boundaries without restarting decay. The result adds `velocity` and `isDone`. Stop sampling on completion or new input. The host applies offsets and schedules frames.

```ts
import { createScroll, scrollBy, createScrollInertia } from 'one-touch/scroll'

const inner = createScroll(120, 100, 15)
const outer = createScroll(500, 100)
const drag = scrollBy([inner, outer], 12)
drag.states.map(state => state.offset) // [20, 7]
const sample = createScrollInertia(drag.states, 1)
sample(16).activeIndex // 1
```

Call `gesture.disable(name)` or `gesture.enable(name)` for one plugin. Call `gesture.disable()` to cancel the current session and clear pending tasks. After `gesture.enable()`, input starts with a new press. Replacing the manager preserves each plugin’s enabled state. After mount, call `gesture.updateOptions(patch)` with registered option keys, for example `gesture.updateOptions({ pan: { threshold: 8 } })` with the preset. Changed settings cancel the gesture and reinstall plugins while retaining subscriptions. Patches affect only the current manager and are ignored before mount. Keep persistent changes in framework options.

## Inspect installed plugins

The three manager queries return independent read-only snapshots. They preserve the current gesture and never rerun `setup` or `resolveOptions`.

- `getPlugins()` lists `name`, `events`, `protocol` and `meta` in registration order, including disabled plugins. Authors can supply `meta.description`, `meta.tags` and the release version in `meta.version`. The separate `protocol` field matches `PLUGIN_PROTOCOL`.
- `getDependencyGraph()` lists registered names in `nodes`. Each entry in `edges` points from `consumer` to `provider`, with required dependencies first for each consumer. Missing optional providers remain in the graph with both `required` and `installed` set to `false`.
- `getPluginOptions(name)` accepts registered names only. It returns plugin `defaults`, the `factory` options, explicit manager `overrides` and the `resolved` value passed to `setup`.

Check individual fields for `undefined` before use. Snapshots copy arrays and own enumerable data fields, preserving cycles. Functions, accessors, typed arrays and `DataView` appear as `undefined`. Plugins still receive the original values.

## Plugin lifecycle tracing

Pass both `trace` and `lifecycleNow: () => performance.now()` to time plugins. The manager skips timing if either option is absent. Filter on `entry.kind === 'lifecycle'` to read the registration name `plugin`, operation `phase`, completion status `outcome`, logical `timeStamp` and elapsed `durationMs`.

Import `createDebugger` from `one-touch/devtools` or `@one-touch/devtools`. Pass `inspector.trace` to the manager and call `inspector.getPluginStats(manager.getPlugins())` to group calls by registration and phase in inventory order. Each row reports `count` and four durations in milliseconds, `totalMs`, `meanMs`, `p95Ms` and `maxMs`.

## Plugin diagnostics

Call `debug(label, value)` in an input hook or a scheduled callback. `PluginDebugValue` from `one-touch/plugin` or `@one-touch/plugin` accepts strings, numbers, booleans and `null`. The manager ignores nonfinite numbers and objects. It creates no debug records without a `trace` callback.

In `trace(entry)`, narrow `GestureTrace` with `entry.kind === 'debug'` to read `plugin`, `label`, the scalar `value` and logical `timeStamp` in milliseconds. Diagnostics arrive synchronously in call order without emitting gestures or changing arbitration.

## one-touch/accessibility

Keyboard editing, focus, announcements and reduced motion.

- **Functions** `createKeyboardDrag`, `createKeyboardResize`, `createKeyboardSort`, `createKeyboardNavigation`, `createFocusManager`, `createAnnouncer`, `createReducedMotion`
- **Types** `KeyboardChange`

### Keyboard editing

Use one editor per control. `createKeyboardDrag(step, options?)` and `createKeyboardResize(step, options)` reuse the movement and resize constraints from `@one-touch/interactions`. Supply a positive step in local units and select the resize edges. `createKeyboardSort(count, columns)` reports the source and final insertion indices in row-major order. Use one column for a vertical list.

Call `handle(key, input, repeat?)` with a rectangle or sort index. Space or Enter captures the input. Arrows preview changes. Space or Enter again commits. Escape or `cancel()` restores the original value. Each handled action returns a `KeyboardChange` with `initial`, `value` and `phase` (`start`, `preview`, `commit`, `cancel`). Ignore undefined results. Apply previews visually and persist only on commit.

### Focus and feedback

- `createKeyboardNavigation(count, columns, disabled?)(index, key)` moves along rows or columns without wrapping, skipping disabled indices. Home and End select the first and last enabled items. At an edge the index stays fixed. Unrelated keys return undefined.
- `createFocusManager(count, columns, focus, disabled?)` keeps one tab stop. Render `tabIndex(i)`, call `sync(i)` on native focus, and route navigation keys to `handle(key)`. The host callback focuses the new item. `index` is −1 when none is available. Recreate the manager when the layout or disabled list changes.
- `createAnnouncer(publish)` sends localized text to a host live region, skipping consecutive duplicates. Send an empty string to clear it. `createReducedMotion(readPreference)` checks the host setting on each call and returns zero or the supplied duration in ms. Apply the final state directly for zero duration.

For browsers, use `bindKeyboard` from `one-touch/dom` on a named, focusable control. Keep Tab and native activation available. Cancel on blur and detach listeners on unmount.

```ts
import { createKeyboardSort, createAnnouncer } from 'one-touch/accessibility'

const sort = createKeyboardSort(4, 1)
const announce = createAnnouncer(console.log)
sort.handle(' ', 0)
sort.handle('ArrowDown', 0)
const result = sort.handle('Enter', 0)
if (result?.phase === 'commit') announce(String(result.value + 1)) // 2
```

## Geometry, motion and controls

- `one-touch/math` — `add`, `subtract`, `multiply`, `normalize`, `dot`, `cross`, `containsCirclePoint`, `containsPolygonPoint`, `getClosestPointOnSegment`

- `one-touch/physics` — `createSnap`, `createFriction`, `createBounce`, `createFollow`, `SnapOptions`, `BounceOptions`

- `one-touch/interactions` — `createLasso`, `createGroupTransform`, `createReorder`, `createPathDrag`, `createJoystick`, `createRange`, `createAutoScroll`, `JoystickOptions`, `RangeOptions`

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
