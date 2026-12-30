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

Import `bindTrackpad(target, listener)` from `one-touch/dom`. The listener receives a `TrackpadSample` and the original `WheelSample`. Scrolling produces `deltaX` and `deltaY` in CSS pixels (16 per line, 800 per page) with `scale` equal to 1. Ctrl+wheel from a pinch or mouse wheel yields zero translation. Multiply zoom by `scale` around `clientX` and `clientY`. Browser defaults continue unless you call `event.preventDefault?.()`. Call the returned cleanup on unmount.

In `createNestedGesture`, `accepts(frame, delta)` can return a boolean or the signed displacement to consume. Each component must lie between zero and its input component. At 40 px with a 50 px limit, return `{ x: 10, y: 0 }` for a 30 px rightward move. The child receives a boundary move and cancellation. The parent starts there and receives the remaining 20 px in the same frame. Set both `pan.threshold` values to 0 for immediate feedback. Keep committed offsets on handoff. By default, priority resets on the next press. Calling `cancel()` clears pending work in every candidate.

Import `consumeScroll` from `one-touch/dom` or `@one-touch/dom`. Use `accepts: (_, delta) => consumeScroll(element, delta, 'y')` on a scroll candidate. It updates the scroll offset synchronously and returns consumed finger movement in CSS pixels. Omit the axis to follow the dominant direction or pass `'x'` or `'y'` to yield perpendicular drags. It suppresses cross-axis jitter while scrolling and passes excess movement to the next candidate at an edge. Use nonnegative scroll offsets, disable smooth scrolling and set `touchAction: 'none'` for manual coordination. Apply the scroll only once. For browser-controlled vertical scrolling, set `pan-y` before contact and reserve vertical movement in the router’s `native` callback.

Use `createNestedGesture(candidates, native, { reselectOnDirectionChange: true })` to reconsider higher priorities on reversal or a dominant axis change. Pass `undefined` for an unused native callback. The default is one-way handoff. A parent stays active if higher priorities decline. Native reservation lasts until release. A synthetic start marks `isHandoff` to suppress taps and holds. Reset attempts every candidate before rethrowing the first cleanup error.

`consumeScroll` chooses x on a tie. It accumulates fractional CSS pixels per element and axis, returning excess only at the geometric edge. Pass the original router delta to each scroller. Each press starts fresh, even for a late parent. Stationary moves retain fractions. External scrolling replaces the cached position. Outside the router, send a zero vector once at the start of each press.

In Playground, expand **Recognizers, composition and custom plugin**. Enable `travel`, choose an axis and distance, then compare `race` against `exclusive`, `sequence` or `simultaneous` for two distinct plugins in priority order. Travel fires once at the first qualifying single-finger move. Enable or disable each plugin independently. JSON stores the policy and settings. The generated Vitest file embeds the plugin and asserts payloads, order and times. To adapt the plugin locally edit `examples/vanilla/inspectPreset.ts` and rebuild. Imported JSON selects registered code only. Replay preserves `isHandoff`.

A handoff starts at a synthetic boundary. On the first frame, reject `isHandoff === true` in custom edge recognizers and call `fail()` to release competitors. Built-in edge swipes require a physical edge press. If `native`, `accepts` or a synchronous callback throws, the router clears all candidates and pending timers before rethrowing the original error. Resume with a fresh press. Cancellation and disabling forward cancellation to the active owner and reset the other candidates once. Destruction silently resets the candidates.

On release, supply the remaining contacts in `points` and the lifted contacts at their final coordinates in `changedPoints`. The transform measures the previous IDs once before rebasing on the survivors. Apply the final matrix in `onTransformEnd` as well as `onTransform`. Active pinch, rotation and two-finger pan gestures include this last step in their end events. A replacement contact starts a new baseline.
