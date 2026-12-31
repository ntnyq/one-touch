<p align="center"><img src="./logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">OneTouch</h1>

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
  <a href="https://one-touch.ntnyq.dev/packages/one-touch">API and examples</a>
</p>

Type-safe, composable multi-touch gestures for the web and mini programs. Recognize taps, pans, swipes, pinches, and rotations, or build custom gestures with extensible recognizers. Includes React hooks and Vue composables.

Bind an H5 element with [bindGesture](https://one-touch.ntnyq.dev/packages/dom). For WeChat, Taro React, Taro Vue and uni-app Vue 3, forward component events with [createTouchHandlers](https://one-touch.ntnyq.dev/packages/miniprogram). Use one binding per surface.

Use `useGesture` in [Vue](https://one-touch.ntnyq.dev/packages/vue) or [React](https://one-touch.ntnyq.dev/packages/react) to manage sessions and clean up automatically on unmount. Bind an element ref in the browser or use `handlers` in mini programs.

```sh
pnpm add one-touch
```

## Agent skill

Run this command from the root of the one-touch source repository to install the `one-touch` skill.

```sh
pnpm dlx skills add ./skills/one-touch
```

Add `-g` to make the skill available across projects. In Codex, try “`$one-touch` Choose a binding for this project, add horizontal dragging to this React component, preserve vertical page scrolling, and clean up on unmount.”

## Root exports

- **Functions** `normalizeTouch`, `createGesture`
- **Constants** `INPUT_TYPE`
- **Types** `CoreGestureOptions`, `GestureFrame`, `GestureInput`, `GestureInstance`, `InputType`, `Point`, `TouchEventLike`, `TouchPoint`, `GestureOptions`, `MotionEvent`, `PinchEvent`, `RotateEvent`, `TwoFingerPanEvent`, `TransformEvent`

The root `createGesture` is an alias for `createBasicGesture` from `one-touch/recognizers`. It returns a `GestureManager` with `subscribe()` and `extensions`. Import the `GestureManager` type from `one-touch/manager`. See the [entry point reference](https://one-touch.ntnyq.dev/guide/api) for platform adapters, framework bindings and plugin APIs.

Configure registered plugins by name at the top level. For example, `createGesture({ plugins: [edge], edge: { width: 32 }, pan: { threshold: 12 } })` configures both a custom plugin and the built-in pan gesture.

## Example

Create one session per interaction area. This example logs the position (20, 40) and a duration of 80 ms on release.

```ts
import { createGesture, normalizeTouch } from 'one-touch'

const gesture = createGesture({
  onTap(frame) {
    console.log(frame.center, frame.duration)
  },
  onPan({ delta }) {
    console.log(delta.x, delta.y)
  },
})

const point = { identifier: 1, clientX: 20, clientY: 40 }
gesture.feed(
  normalizeTouch('start', {
    timeStamp: 0,
    touches: [point],
    changedTouches: [point],
  }),
)
gesture.feed(
  normalizeTouch('end', {
    timeStamp: 80,
    touches: [],
    changedTouches: [point],
  }),
)
gesture.destroy()
```

Forward touchstart, touchmove, touchend and touchcancel to normalizeTouch using start, move, end and cancel. Use events from the same interaction area. Keep the instance between events. Call cancel() on interruption and destroy() when the component unmounts.

Use `one-touch/core` for raw sessions, `one-touch/math` for geometry and `one-touch/recognizers` for the built-in gesture factory. [API](https://one-touch.ntnyq.dev/guide/api)

Register selected gestures with `one-touch/manager` and define [custom plugins](https://one-touch.ntnyq.dev/develop/plugin-api) with `one-touch/plugin`.

[MIT](LICENSE)

Import `createRecorder`, `replay` and `createDebugger` from `one-touch/devtools`. Pass the playback clock to the root `createGesture`. See [Recording, playback and debugging](https://one-touch.ntnyq.dev/packages/devtools).

Register [advanced gestures](https://one-touch.ntnyq.dev/packages/recognizers) from `one-touch/recognizers`, bind [wheel and hover](https://one-touch.ntnyq.dev/packages/dom) from `one-touch/dom`, and import [physics](https://one-touch.ntnyq.dev/packages/physics) separately from `one-touch/physics`.

## Canvas and mini game entry points

Pass `mapPoint` to `createGesture` to work in scene units. Import `createCanvasMapper` from `one-touch/math`. Import `bindMiniGame` and the `MiniGameTarget` type from `one-touch/miniprogram` for global game input.

[Platform compatibility](https://one-touch.ntnyq.dev/develop/compatibility)

## Integration and upgrades

The root works without React or Vue. Install the matching peer before importing `one-touch/react` (React 18 or 19) or `one-touch/vue` (Vue 3.3 or later in 3.x).

[Release checks and compatibility](https://one-touch.ntnyq.dev/develop/release)

## Pan intent and velocity

`pan.axis` accepts `'auto'` (default), `'x'` or `'y'`. At `axisThreshold`, the larger absolute displacement determines the initial axis. Ties favor x. The default of 0 defers the decision to `threshold` (default 8). An initial mismatch withdraws pan for the session. Both thresholds must be met before `panStart`.

`transform.shouldPreserveMotion` defaults to `true` and retains accumulated motion across contact changes. Set it to `false` to restart the transform when contacts change.

Pan events carry `isIntentional: true` and the first decision as `initialDirection`. In auto mode, `axis` follows total displacement. A specified axis or `shouldLockAxis: true` fixes the axis and restricts `direction` to that component of the frame delta. `shouldLockAxis` defaults to `false`. Both components of `movement` and `delta` remain available. The platform controls native scrolling.

`MotionEvent.velocity` and swipe recognition still use average velocity. `instantaneousVelocity` measures the frame delta per millisecond and `speed` is its magnitude. `direction` reports `left`, `right`, `up`, `down` or `none` at rest. `releaseVelocity` smooths each component by elapsed time and resets it on reversal. Two consecutive samples at the same position at least 60 ms apart clear momentum. Equal timestamps give zero instantaneous velocity and retain the last release estimate.

Managers returned by `createManager` and the root `createGesture` accept `disable('pan')` and `enable('pan')`. Use a registered plugin name, e.g. `tap` controls all three tap events. Changing membership cancels the entire session, clears pending tasks and takes effect on the next press. Repeating the same named setting preserves the session. `pause()` and `resume()` alias `disable()` and `enable()` without arguments and preserve individual exclusions.

`gesture.updateOptions({ pan: { threshold: 12 } })` updates registered recognizers by name. Plain objects merge one level deep, so an existing `pan.axis` stays in effect. With `tap` installed, use `doubleTap` for matching limits. Set plugins, rules, callbacks, clock and coordinate mapping at creation. Use `subscribe()` to manage subscriptions.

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

Use `gesture.once(name, listener)` to subscribe once. The preset exposes `onMultiTouchStart` and `onMultiTouchEnd` when crossing two active contacts. Import `createViewport` from `one-touch/physics`, `createNestedGesture` from `one-touch/manager`, `createMultiTouch` from `one-touch/recognizers` and `inspectRecording` from `one-touch/devtools`.

## Pen and trackpad input

Read `TouchPoint.pressure` and optional `TouchPoint.pen` in `onInput`. Pen `tiltX`, `tiltY` and `twist` use degrees. Barrel pressure (`tangentialPressure`) ranges from −1 to 1. The DOM adapter fills missing pen axes with zero. Mapping, recording and replay preserve these fields.

Import `bindTrackpad(target, listener, options?)` from `one-touch/dom`. The listener receives a `TrackpadSample` and the original `WheelSample`. Scrolling produces `deltaX` and `deltaY` in CSS pixels (16 per line, 800 per page) with `scale` equal to 1. Ctrl+wheel from a pinch or mouse wheel yields zero translation. Multiply zoom by `scale` around `clientX` and `clientY`. Call the returned cleanup on unmount.

In `createNestedGesture`, `accepts(frame, delta)` can return a boolean or the signed displacement to consume. Each component must lie between zero and its input component. At 40 px with a 50 px limit, return `{ x: 10, y: 0 }` for a 30 px rightward move. The child receives a boundary move and cancellation. The parent starts there and receives the remaining 20 px in the same frame. Set both `pan.threshold` values to 0 for immediate feedback. Keep committed offsets on handoff. By default, priority resets on the next press. Calling `cancel()` clears pending work in every candidate.

Import `consumeScroll` from `one-touch/dom` or `@one-touch/dom`. Use `accepts: (_, delta) => consumeScroll(element, delta, 'y')` on a scroll candidate. It updates the scroll offset synchronously and returns consumed finger movement in CSS pixels. Omit the axis to follow the dominant direction or pass `'x'` or `'y'` to yield perpendicular drags. It suppresses cross-axis jitter while scrolling and passes excess movement to the next candidate at an edge. Use nonnegative scroll offsets, disable smooth scrolling and set `touchAction: 'none'` for manual coordination. Apply the scroll only once. For browser-controlled vertical scrolling, set `pan-y` before contact and reserve vertical movement in the router’s `native` callback.

Use `createNestedGesture(candidates, native, { reselectOnDirectionChange: true })` to reconsider higher priorities on reversal or a dominant axis change. Pass `undefined` for an unused native callback. The default is one-way handoff. A parent stays active if higher priorities decline. Native reservation lasts until release. A synthetic start marks `isHandoff` to suppress taps and holds. Reset attempts every candidate before rethrowing the first cleanup error.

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

`normalizeTouch` converts an invalid release or cancellation to an empty cancel frame when coordinates or time are nonfinite or active IDs repeat. A missing list or contact, or a list length outside the nonnegative safe integer range, triggers cancellation in any phase. The session reuses its last center, clears pending recognition and retains the host event in `rawEvent`. A manager clears its session and rethrows the original plugin or callback error.

When a bare session rejects a release or cancellation during coordinate mapping, `bindGesture` resets the stale contacts and rethrows the original error. If `onInput` throws after a partial release was accepted, the remaining contacts stay active.

## Wheel and mouse input

Both `bindWheel` and `bindTrackpad` accept a third argument of type `WheelOptions`. Listeners are passive by default. If an existing handler calls `preventDefault`, pass `{ passive: false }` and call `event.preventDefault?.()` only when `event.cancelable === true`.

A mouse drag is canceled on element or window blur, a context menu, or a move whose `buttons` mask reports the primary button released. Capture is released. Missing button data and pen or touch moves do not trigger this check.

## Choosing a factory

Use `createSession` and `CoreGestureOptions` from `one-touch/core` to receive frames. The existing core names `createGesture` and `GestureOptions` remain aliases. The root `createGesture` installs the preset. Use `createManager` from `one-touch/manager` to select recognizers.

React and Vue expose `usePluginGesture` alongside `useGesture`. Pass a stable `plugins` tuple to install exactly those recognizers. `PluginGestureOptions` infers callbacks and rule names from the tuple. Tap alone accepts a 9 px move by default. Adding Pan can suppress the same tap.
