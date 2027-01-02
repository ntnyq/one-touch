# OneTouch

Use `useGesture` in [Vue](vue.md) or [React](react.md) for automatic cleanup on unmount. Bind an element ref in the browser or use `handlers` in mini programs.

To select recognizers or set priorities, use [createManager and composition rules](../guide/composition.md). The manager accepts the same input and platform adapters as `createGesture`.

Install the published package once with `pnpm add one-touch`. The root entry combines session tracking and built-in recognition. Use one instance per interactive surface.

Bind an H5 element with [bindGesture](./dom.md). For WeChat, Taro React, Taro Vue and uni-app Vue 3, forward component events with [createTouchHandlers](./miniprogram.md). Use one binding per surface.

`createGesture()` validates recognizer settings at setup. Invalid thresholds or timer delays throw `RangeError`. Change installed settings with `updateOptions()`. Rejected updates preserve the active session.

Use `createReanimatedAdapter` from `one-touch/react-native-reanimated` for UI-thread pan, pinch and rotation. [React Native Reanimated](react-native-reanimated.md)

Set `touchAction: 'compute'` to derive scrolling and zoom from enabled recognizers. Use `only: ['pan']` and `pan: { axis: 'x' }` to keep vertical scrolling and viewport pinch zoom. Omit `touchAction` to preserve existing CSS. Explicit CSS values take precedence.

## Root exports

- **Functions** [`normalizeTouch`](../api/core.md#normalize-touch), [`createGesture`](../api/basic.md#create-gesture)
- **Constants** [`INPUT_TYPE`](../api/core.md#input-type)
- **Types** [`CoreGestureOptions`](../api/core.md#core-gesture-options), [`GestureFrame`](../api/core.md#gesture-frame), [`GestureInput`](../api/core.md#gesture-input), [`GestureInstance`](../api/core.md#gesture-instance), [`InputType`](../api/core.md#input-type-union), [`Point`](../api/math-geometry.md#point), [`TouchEventLike`](../api/core.md#touch-event-like), [`TouchPoint`](../api/core.md#touch-point), [`GestureOptions`](../api/basic.md#gesture-options), [`MotionEvent`](../api/motion-events.md#motion-event), [`PinchEvent`](../api/motion-events.md#pinch-event), [`RotateEvent`](../api/motion-events.md#rotate-event), [`TwoFingerPanEvent`](../api/motion-events.md#two-finger-pan-event), [`TransformEvent`](../api/motion-events.md#transform-event)

The root `createGesture` is an alias for `createBasicGesture` from `one-touch/recognizers`. It returns a `GestureManager` with `subscribe()` and `extensions`. Import the `GestureManager` type from `one-touch/manager`. See the [entry point reference](../guide/api.md) for platform adapters, framework bindings and plugin APIs.

Import [`validatePlugins`](../api/registrations.md#validate-plugins) and the [`PluginDiagnostic`](../api/registrations.md#plugin-diagnostic) type from `one-touch/manager` to check an ordered list and its composition rules before installation.

Import `definePlugin` and `event` from `one-touch/plugin`. With `events: { increment: event<number>() }`, `createGesture({ plugins: [counter] })` infers the numeric `onIncrement` payload, the settings from `counter.defaults` and the extension returned by setup.

## API

- `createGesture(options?)` accepts [gesture callbacks](./recognizers.md), `onInput` and optional plugins. In `GestureOptions<T, P>`, `T` describes the native event and `P` is the additional plugin tuple.
- Configure additional plugins under `options`. For example, `createGesture({ plugins: [edge], options: { edge: { width: 32 } }, pan: { threshold: 12 } })` configures both a custom plugin and the built-in pan gesture.
- [normalizeTouch(type, event, previous?)](./core.md) converts platform events to snapshots. You can also feed application coordinates directly.
- Use `feed` and `getState` for input and inspection. Use `cancel`, `reset`, `disable`, `enable` and `destroy` to control the [session](./core.md).

Import `createMultiFingerTap`, `createMultiFingerLongPress` and `createMultiFingerPan` from `one-touch/recognizers` and register them in `plugins`. All three default to two contacts. Pass `{ pointers: 3 }` to recognize three-finger taps, long presses and pans. `onMultiFingerLongPress` receives the latest frame once, 500 ms after all contacts arrive by default.

## Example

Move two contacts from (0, 0) and (10, 0) to (5, 0) and (25, 0). The result doubles the distance and maps the original center (5, 0) to (15, 0). The [matrix](./math.md) is cumulative. Apply it to the original content once per update.

```ts
import { createGesture } from 'one-touch'

const gesture = createGesture({
  transform: { minPointers: 1, maxPointers: 2, shouldPreserveMotion: true },
  onTransform({ matrix }) {
    console.log(matrix) // [2, 0, 0, 2, 5, 0]
  },
})
const start = [
  { id: 1, x: 0, y: 0 },
  { id: 2, x: 10, y: 0 },
]
const move = [
  { id: 1, x: 5, y: 0 },
  { id: 2, x: 25, y: 0 },
]
gesture.feed({
  type: 'start',
  timeStamp: 0,
  points: start,
  changedPoints: start,
})
gesture.feed({ type: 'move', timeStamp: 16, points: move, changedPoints: move })
gesture.feed({ type: 'end', timeStamp: 32, points: [], changedPoints: move })
gesture.destroy()
```

Import `createRecorder`, `replay` and `createDebugger` from `one-touch/devtools`. Pass the playback clock to the root `createGesture`. See [Recording, playback and debugging](devtools.md).

Register [advanced gestures](recognizers.md) from `one-touch/recognizers`, bind [wheel and hover](dom.md) from `one-touch/dom`, and import [physics](physics.md) separately from `one-touch/physics`.

## Canvas and mini game entry points

Pass `mapPoint` to `createGesture` to work in scene units. Import `createCanvasMapper` from `one-touch/math`. Import `bindMiniGame` and the `MiniGameTarget` type from `one-touch/miniprogram` for global game input.

[Platform compatibility](../develop/compatibility.md)

## Integration and upgrades

The root works without React or Vue. Install the matching peer before importing `one-touch/react` (React 18 or 19) or `one-touch/vue` (Vue 3.3 or later in 3.x).

[Release checks and compatibility](../develop/release.md)

## Pan intent and velocity

`pan.axis` accepts `'auto'` (default), `'x'` or `'y'`. At `axisThreshold`, the larger absolute displacement determines the initial axis. Ties favor x. The default of 0 defers the decision to `threshold` (default 8). An initial mismatch withdraws pan for the session. Both thresholds must be met before `panStart`.

`transform.shouldPreserveMotion` defaults to `true` and retains accumulated motion across contact changes. Set it to `false` to restart the transform when contacts change.

Pan events carry `isIntentional: true` and the first decision as `initialDirection`. In auto mode, `axis` follows total displacement. A specified axis or `shouldLockAxis: true` fixes the axis and restricts `direction` to that component of the frame delta. Locking defaults to `false`. Both components of `movement` and `delta` remain available. The platform controls native scrolling.

`MotionEvent.velocity` and swipe recognition still use average velocity. `instantaneousVelocity` measures the frame delta per millisecond and `speed` is its magnitude. `direction` reports `left`, `right`, `up`, `down` or `none` at rest. `releaseVelocity` smooths each component by elapsed time and resets it on reversal. Two identical positions at least 60 ms apart clear momentum. Equal timestamps give zero instantaneous velocity and retain the last release estimate.

Managers returned by `createManager` and the root `createGesture` accept `disable('pan')` and `enable('pan')`. Use a registered plugin name, e.g. `tap` controls all three tap events. Changing membership cancels the entire session, clears pending tasks and takes effect on the next press. Repeating the same named setting preserves the session. Call `disable()` to stop all input. Call `enable()` to accept new presses while keeping individually disabled plugins off.

`gesture.updateOptions({ pan: { threshold: 12 } })` updates registered recognizers by name. Plain objects merge one level deep, so an existing `pan.axis` stays in effect. With `tap` installed, call `updateOptions({ tap: { doubleTap: { distance: 16 } } })` to change the distance while preserving the interval. Set plugins, rules, callbacks, clock and coordinate mapping at creation. Use `subscribe()` to manage subscriptions.

Changed fields cancel the current session and clear pending work, including single taps and holds. New settings apply on the next press. Empty or unchanged updates preserve the session. Subscriptions, pause state and disabled plugins survive. All plugins run `setup` again, so read extensions from `gesture.extensions` after the update.

```ts
import { createGesture } from 'one-touch'

const gesture = createGesture({
  pan: {
    axis: 'x',
    axisThreshold: 12,
  },
  onPanEnd(event) {
    console.log(event.initialDirection, event.releaseVelocity.x)
  },
})

gesture.disable('pan')
gesture.enable('pan')
gesture.updateOptions({ pan: { threshold: 12 } })
```

## Interaction controls

Treat input frames as read-only. Use `updateOptions()` to merge one level of recognizer settings. Unbind before attaching the same instance to the same target again.

Use `gesture.once(name, listener)` to subscribe once. The preset exposes `onMultiTouchStart` and `onMultiTouchEnd` when crossing two active contacts. Import `createViewport` from `one-touch/physics`, `createNestedGesture` from `one-touch/manager`, `createMultiTouch` from `one-touch/recognizers` and `inspectRecording` from `one-touch/devtools`.

## Pen and trackpad input

Read `TouchPoint.pressure` and optional `TouchPoint.pen` in `onInput`. Pen `tiltX`, `tiltY` and `twist` use degrees. Barrel pressure (`tangentialPressure`) ranges from −1 to 1. The DOM adapter fills missing pen axes with zero. Mapping, recording and replay preserve these fields.

Import `bindTrackpad(target, listener, options?)` from `one-touch/dom`. The listener receives a `TrackpadSample` and the original `WheelSample`. Scrolling produces `deltaX` and `deltaY` in CSS pixels (16 per line, 800 per page) with `scale` equal to 1. Ctrl+wheel from a pinch or mouse wheel yields zero translation. Multiply zoom by `scale` around `clientX` and `clientY`. Call the returned cleanup on unmount.

In `createNestedGesture`, `accepts(frame, delta)` can return a boolean or the signed displacement to consume. Each component must lie between zero and its input component. At 40 px with a 50 px limit, return `{ x: 10, y: 0 }` for a 30 px rightward move. The child receives a boundary move and cancellation. The parent starts there and receives the remaining 20 px in the same frame. Set both `pan.threshold` values to 0 for immediate feedback. Keep committed offsets on handoff. By default, priority resets on the next press. Calling `cancel()` clears pending work in every candidate.

Import `consumeScroll` from `one-touch/dom` or `@one-touch/dom`. Use `accepts: (_, delta) => consumeScroll(element, delta, 'y')` on a scroll candidate. It updates the scroll offset synchronously and returns consumed finger movement in CSS pixels. Omit the axis to follow the dominant direction or pass `'x'` or `'y'` to yield perpendicular drags. It suppresses cross-axis jitter while scrolling and passes excess movement to the next candidate at an edge. Use nonnegative scroll offsets, disable smooth scrolling and set `touchAction: 'none'` for manual coordination. Apply the scroll only once. For browser-controlled vertical scrolling, set `pan-y` before contact and reserve vertical movement in the router’s `native` callback.

Use `createNestedGesture(candidates, { reselectOnDirectionChange: true })` to reconsider higher priorities on reversal or a dominant axis change. Add `native` to the same object to reserve scrolling for the host. The default is one-way handoff. A parent stays active if higher priorities decline. Native reservation lasts until release. A synthetic start marks `isHandoff` to suppress taps and holds. Reset attempts every candidate before rethrowing the first cleanup error.

`consumeScroll` chooses x on a tie. It accumulates fractional CSS pixels per element and axis, returning excess only at the geometric edge. Pass the original router delta to each scroller. Each press starts fresh, even for a late parent. Stationary moves retain fractions. External scrolling replaces the cached position. Outside the router, send a zero vector once at the start of each press.

In Playground, expand **Recognizers, composition and custom plugin**. Enable `travel`, choose an axis and distance, then compare `race` against `exclusive`, `sequence` or `simultaneous` for two distinct plugins in priority order. Travel fires once at the first qualifying single-finger move. Enable or disable each plugin independently. JSON stores the policy and settings. The generated Vitest file embeds the plugin and asserts payloads, order and times. To adapt the plugin locally edit `examples/vanilla/inspectPreset.ts` and rebuild. Imported JSON selects registered code only. Replay preserves `isHandoff`.

A handoff starts at a synthetic boundary. On the first frame, reject `isHandoff === true` in custom edge recognizers and call `fail()` to release competitors. Built-in edge swipes require a physical edge press. If `native`, `accepts` or a synchronous callback throws, the router clears all candidates and pending timers before rethrowing the original error. Resume with a fresh press. Cancellation and disabling forward cancellation to the active owner and reset the other candidates once. Destruction silently resets the candidates.

On release, supply the remaining contacts in `points` and the lifted contacts at their final coordinates in `changedPoints`. The transform measures the previous IDs once before rebasing on the survivors. Apply the final matrix in `onTransformEnd` as well as `onTransform`. Active pinch, rotation and two-finger pan gestures include this last step in their end events. A replacement contact starts a new baseline.

## Select recognizers for a swipe row

The default `createGesture` installs the preset. Use `createManager` with explicit factories to reduce the bundle. Runtime `disable()` keeps the code. With a 9 px move before release, the default 8 px Pan suppresses Tap even if only Tap has a listener. Tap alone accepts up to 10 px. With the same displacement reported only at release, both configurations emit Tap.

The row reveals an 88 px action when dragged past halfway. Commit only on release, roll back on cancel and require an explicit button press to delete.

```ts
import { bindGesture } from 'one-touch/dom'
import { createManager } from 'one-touch/manager'
import { createTouchHandlers } from 'one-touch/miniprogram'
import { createPan } from 'one-touch/recognizers'

export function createRow(render: (x: number) => void) {
  let saved = 0
  const offset = (x: number) => Math.max(-88, Math.min(0, saved + x))
  return createManager({
    plugins: [createPan({ axis: 'x', shouldLockAxis: true })],
    onPan: ({ movement }) => render(offset(movement.x)),
    onPanEnd({ movement }) {
      saved = offset(movement.x) < -44 ? -88 : 0
      render(saved)
    },
    onPanCancel: () => render(saved),
  })
}

export function mountRow(surface: HTMLElement) {
  const row = createRow(x => {
    surface.style.transform = `translateX(${x}px)`
  })
  const unbind = bindGesture(surface, row, { touchAction: 'pan-y pinch-zoom' })
  return () => {
    unbind()
    row.destroy()
  }
}

export function setupWeChatRow(render: (x: number) => void) {
  const row = createRow(render)
  return {
    handlers: createTouchHandlers(row),
    hide: row.cancel,
    unload: row.destroy,
  }
}
```

Use one instance per row. On WeChat, render with `setData`, forward start, move, end and cancel to the matching handlers, and call `hide` and `unload` on page lifecycle changes. Choose `bindtouchmove` for propagation or `catchtouchmove` to intercept, then test the scroll container on the host.

Keep CSS defaults on buttons. For a vertical drawer inside a horizontal scroller try `pan-x pinch-zoom`. Reserve `none` for custom zoom areas and provide zoom buttons. For frame-only input use `import { createSession } from 'one-touch/core'`.

## Input validation and recovery

Both `points` and `changedPoints` require finite x and y, including the last release. Direct `feed` throws `RangeError` for nonfinite coordinates or timestamps before calling `mapPoint`. Mapped coordinates must also be finite. An ID may occur in both lists, but active IDs must be unique. A bare session keeps its last accepted frame on validation failure. If `onInput` throws, the frame has already been accepted. Resume with the same contacts or call `reset()` to discard them.

`normalizeTouch` checks timestamps, coordinates, IDs and supplied pressure for finite numbers. Each list must contain distinct IDs and have a nonnegative safe integer length with no missing contacts. Missing events or lists also fail validation. For invalid `start` and `move`, the session ignores the empty input and keeps the previous frame. Invalid `end` and `cancel` produce an empty cancellation using the last center. The manager clears pending recognition. The input retains the host event in `rawEvent`. Plugin and callback errors still clear the manager session and propagate to the caller.

When a bare session rejects a release or cancellation during coordinate mapping, `bindGesture` resets the stale contacts and rethrows the original error. If `onInput` throws after a partial release was accepted, the remaining contacts stay active.

## Wheel and mouse input

Both `bindWheel` and `bindTrackpad` accept a third argument of type `WheelOptions`. Listeners are passive by default. If an existing handler calls `preventDefault`, pass `{ passive: false }` and call `event.preventDefault?.()` only when `event.cancelable === true`.

A mouse drag is canceled on element blur, a context menu, or a move whose `buttons` mask reports the primary button released. Capture is released. The binding ignores missing button data and skips button checks for touch input.

The binding applies `pointerCancel` when a pen moves with `buttons: 0` after reporting a pressed button, or emits `pointerout` with `buttons: 0` and no `relatedTarget`. Crossing between elements or consistently reporting zero buttons on moves does not trigger this check.

## Choosing a factory

Use `createSession` and `CoreGestureOptions` from `one-touch/core` to receive frames. The root `createGesture` installs the preset. Use `createManager` from `one-touch/manager` to select recognizers.

React and Vue expose `usePluginGesture` alongside `useGesture`. Pass a stable `plugins` tuple to install exactly those recognizers. `PluginGestureOptions` infers callbacks and rule names from the tuple. Tap alone accepts a 9 px move by default. Adding Pan can suppress the same tap.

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

For keyboard dragging, sorting, resizing, focus navigation and announcements see [one-touch/accessibility](./accessibility.md).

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

Import `createDebugger` from `one-touch/devtools` or `@one-touch/devtools`. Pass `inspector.trace` to the manager and call `inspector.getPluginStats(manager.getPlugins())` to group calls by registration and phase in inventory order. Each row reports `count` and four durations in milliseconds, `totalMs`, `meanMs`, `p95Ms` and `maxMs`. See [timing boundaries and nested calls](../packages/devtools.md#plugin-lifecycle-tracing).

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
