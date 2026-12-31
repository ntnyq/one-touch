# API reference

## Entry points

Each package page lists its exported types. Use `import type` for type-only imports.

Each entry ships ESM and declarations. See [release checks and compatibility](../develop/release.md) before upgrading.

| Import                                                           | Functions, directives and constants                                                                                                                                                                                                                                                                                                                        |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`one-touch`](../packages/one-touch.md)                          | `INPUT_TYPE`, `normalizeTouch`, `createGesture`                                                                                                                                                                                                                                                                                                            |
| [`one-touch/core`](../packages/core.md)                          | `createGesture`, `createSession`, `INPUT_TYPE`, `normalizeTouch`                                                                                                                                                                                                                                                                                           |
| [`one-touch/manager`](../packages/manager.md)                    | `createManager`, `createExclusiveRule`, `createRaceRule`, `createSequenceRule`, `createSimultaneousRule`, `createNestedGesture`                                                                                                                                                                                                                            |
| [`one-touch/plugin`](../packages/plugin.md)                      | `definePlugin`, `defineRecognizer`, `PLUGIN_PROTOCOL`                                                                                                                                                                                                                                                                                                      |
| [`one-touch/recognizers`](../packages/recognizers.md)            | `createBasicGesture`, `createDefaultPlugins`, `createLongPress`, `createPan`, `createPinch`, `createRotate`, `createSwipe`, `createTap`, `createTransform`, `createTwoFingerPan`, `createMultiTap`, `createTwoFingerTap`, `createMultiFingerSwipe`, `createLongPressPan`, `createDoubleTapPan`, `createEdgeSwipe`, `createPressRepeat`, `createMultiTouch` |
| [`one-touch/physics`](../packages/physics.md)                    | `clamp`, `rubberband`, `snap`, `createDecay`, `createSpring`, `createViewport`                                                                                                                                                                                                                                                                             |
| [`one-touch/math`](../packages/math.md)                          | `getAngle`, `getCenter`, `composeTransform`, `createCanvasMapper`, `getDistance`                                                                                                                                                                                                                                                                           |
| [`one-touch/dom`](../packages/dom.md)                            | `bindGesture`, `bindWheel`, `bindTrackpad`, `bindHover`, `consumeScroll`                                                                                                                                                                                                                                                                                   |
| [`one-touch/miniprogram`](../packages/miniprogram.md)            | `createTouchHandlers`, `bindMiniGame`                                                                                                                                                                                                                                                                                                                      |
| [`one-touch/vue`](../packages/vue.md)                            | `useGesture`, `usePluginGesture`, `vGesture`                                                                                                                                                                                                                                                                                                               |
| [`one-touch/react`](../packages/react.md)                        | `useGesture`, `usePluginGesture`                                                                                                                                                                                                                                                                                                                           |
| [`one-touch/devtools`](../packages/devtools.md)                  | `createRecorder`, `replay`, `createDebugger`, `inspectRecording`                                                                                                                                                                                                                                                                                           |
| [`@one-touch/bindings`](../packages/bindings.md)                 | `createBinding`, `createPluginBinding`                                                                                                                                                                                                                                                                                                                     |
| [`@one-touch/test-utils`](../packages/test-utils.md)             | `createGestureDriver`, `createInput`, `createTestClock`                                                                                                                                                                                                                                                                                                    |
| [`@one-touch/test-utils/dom`](../packages/test-utils.md)         | `createDOMDriver`                                                                                                                                                                                                                                                                                                                                          |
| [`@one-touch/test-utils/miniprogram`](../packages/test-utils.md) | `createMiniProgramDriver`, `createMiniGameDriver`                                                                                                                                                                                                                                                                                                          |
| [`@one-touch/test-utils/playwright`](../packages/test-utils.md)  | `createPlaywrightDriver`                                                                                                                                                                                                                                                                                                                                   |

Install `@one-touch/bindings` directly for custom framework integrations. The other subpaths also have standalone packages. These packages expose additional names.

- `@one-touch/manager` `createLogicalClock`, `PluginRegistration`, `TRACE`
- `@one-touch/math` `TURN_DEGREES`
- `@one-touch/plugin` `CALLBACK_PREFIX`, `POINTER_COUNT`, `EDGE`, `AXIS`, `DIRECTION`, `CallbackName`, `GestureCallbacks`

Pass `mapPoint` to `createGesture` to work in scene units. Import `createCanvasMapper` from `one-touch/math`. Import `bindMiniGame` and the `MiniGameTarget` type from `one-touch/miniprogram` for global game input. [Platform compatibility](../develop/compatibility.md)

Install `@one-touch/miniprogram` directly and copy [transform.wxs](../packages/miniprogram.md#wxs) or [native.uts](../packages/miniprogram.md#uts) from its package root into your project. Load the local file with the corresponding platform toolchain.

## Choosing a session

- `createSession` from `one-touch/core` creates a `GestureInstance` with `onInput`. Its `GestureOptions` is an alias for `CoreGestureOptions`.
- The root `createGesture` and `createBasicGesture` from `one-touch/recognizers` install the default plugins. Both return a `GestureManager` with session controls, `subscribe(name, listener)` and `extensions`.
- `createManager({ plugins, rules })` installs only the supplied plugins. `rules` is optional. Configure plugins by name at the top level. The function returned by `subscribe` unsubscribes the listener.

`createGesture({ plugins: [edge], edge: { width: 32 } })` appends a custom plugin after the built-ins. Keep existing top-level thresholds. See the [plugin API](../develop/plugin-api.md) for inferred events, options and instance extensions.

## Input and sessions

The session freezes each accepted frame, its center, both contact lists, each contact and its pen data. Copy values before editing them. The original input and `rawEvent` stay under the caller’s control.

`mapPoint` runs once per entry in each list. The same ID can have different coordinates in the two lists. Manual cancellation reuses the mapped coordinates.

Both `bindGesture` and `bindMiniGame` reject duplicate target and session pairs. Unbind before reusing a pair. Independent sessions can share a target.

Pass `gesture.getState()?.points ?? []` as the third argument to `normalizeTouch` to retain only contacts tracked here and new contacts from this start. Omitting it copies the full active list. Both adapters apply this filter automatically.

`normalizeTouch(type, event, previous?)` copies identifier, clientX, clientY and optional force from touches and changedTouches. Pass `createGesture<MyEvent>()` to preserve the native event type in `frame.rawEvent`. Manual cancellation has no native event.

`feed({ type, timeStamp, points, changedPoints })` accepts a timestamp in milliseconds, the full active contact list after the change and the changed contacts including releases. Each point has numeric id, x and y. The returned frame is also delivered to onInput. Contacts retain arrival order. The final center falls back to released points, then the previous center. Check isFirst, isLast and duration for session boundaries.

Duplicate active identifiers and nonfinite timestamps throw RangeError. Time cannot move backwards within a session. Empty starts and moves and non-start input while idle return undefined.

| Method               | Effect                                          |
| -------------------- | ----------------------------------------------- |
| getState()           | Active frame or undefined                       |
| cancel()             | Cancel at the latest timestamp and clear timers |
| reset()              | Silently clear state and timers                 |
| disable() / enable() | Cancel and pause / accept new sessions          |
| destroy()            | Permanently stop processing and clear timers    |

## Gesture options

At creation, a top-level plugin option replaces that plugin’s factory settings in full. Later, `updateOptions()` merges plain objects one level deep, including objects with a null prototype. Nested values are replaced as a whole.

When scheduling a host timer, the manager throws `RangeError` for delays above 2,147,483,647 ms. An injected `clock` can support longer finite delays.

Recognizers validate and capture settings during setup. Invalid values throw `RangeError` during manager creation or `updateOptions()`. A rejected update preserves the active session. Use `updateOptions()` to change installed thresholds.

- Comparison limits such as distance, speed, tolerance, maximum duration and activation thresholds accept nonnegative numbers including `Infinity`. Use `threshold: 0` for immediate eligibility or `threshold: Infinity` to prevent activation on finite movement.
- Timer delays and `doubleTap.interval` must be finite and nonnegative. `pressRepeat.interval` must be finite and positive. The gaps for `multiTap` and `doubleTapPan` only compare timestamps and accept `Infinity`.
- Pinch requires a finite nonnegative `minScale` and a positive `maxScale` at least as large. The default range is 0 to `Infinity`. Transform limits must each be 1 or 2, with the minimum at most the maximum.
- `edgeSwipe.boundary` accepts any finite coordinate, including negative values. Use a positive safe integer for `multiTap.count` and a safe integer of at least 2 for `multiFingerSwipe.pointers`.

| Option and default                                              | Callback                                                                             |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| tap.maxDuration 250 ms, tap.tolerance 10                        | onTap immediately on release                                                         |
| doubleTap.interval 300 ms, doubleTap.distance 24                | onSingleTap after the window or an incompatible tap, onDoubleTap for a matching pair |
| longPress.delay 500 ms, longPress.tolerance 10                  | onLongPress with the latest frame                                                    |
| pan.threshold 8                                                 | onPanStart, onPan, onPanEnd or onPanCancel                                           |
| swipe.distance 30, swipe.velocity 0.3, swipe.maxDuration 500 ms | onSwipe at release                                                                   |

A pan begins on a qualifying move and suppresses taps and pending holds. A second finger interrupts single-contact recognition until the next session. Pan and swipe events expose delta since the previous frame, movement since touch down and average velocity in input units per millisecond. A swipe may follow a pan.

## Pair gestures and transforms

| Option and default                                                | Callbacks                                                                    |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| pinch.threshold 0.02, minScale 0, maxScale Infinity               | onPinchStart, onPinch, onPinchEnd, onPinchCancel                             |
| rotate.threshold 3°                                               | onRotateStart, onRotate, onRotateEnd, onRotateCancel                         |
| twoFingerPan.threshold 8                                          | onTwoFingerPanStart, onTwoFingerPan, onTwoFingerPanEnd, onTwoFingerPanCancel |
| transform.minPointers 1, maxPointers 2, shouldPreserveMotion true | onTransformStart, onTransform, onTransformEnd, onTransformCancel             |

With exactly two contacts, each pair gesture checks its own threshold. The first qualifying move emits Start followed by an update. Each subsequent move emits an update. Lifting below two contacts emits End. Replacement, a third contact or session cancellation emits Cancel. Each new pair starts fresh.

- `scale` starts at 1 and `deltaScale` is the frame ratio. Pinch tests the absolute difference from 1. Optional `pinch.minScale` and `pinch.maxScale` bound only pinch output. The default range is 0 to Infinity. Use a positive range containing 1.
- `rotation` accumulates clockwise degrees across full turns. `deltaRotation` uses the shortest signed angle across ±180°. Below a separation of 0.000001 input units, scale and rotation pause. The first valid separation restores the baseline.
- Two-finger pan tests the length of the center displacement. Average `velocity` is measured from pair formation in input units per millisecond.
- `transform` emits Start on entering the configured range and updates on subsequent frames independently of pair thresholds. Each pointer limit accepts 1 or 2. Adding or replacing contacts preserves totals without moving the pivot. Lifting contacts measures the final positions from both lists before switching to the survivors. Apply the matrix on `transformEnd` too. With `shouldPreserveMotion: false`, a change ends or cancels the old transform and starts a new one. Lifting below the minimum ends tracking. Exceeding the maximum or cancelling interrupts it.
- `translation` and `movement` sum center displacement excluding contact changes. Rotation and scaling around the pivot also affect the matrix offset. Render with the full [affine matrix](../packages/math.md) as in the [transform example](../packages/one-touch.md).

## Geometry

`getDistance(a, b)` uses Euclidean distance. `getAngle(a, b)` measures clockwise degrees from the positive horizontal axis in screen coordinates and returns zero for coincident points. `getCenter(points)` returns the arithmetic mean or undefined for an empty list.

See [composition and custom recognizers](composition.md) to distinguish dragging, swiping and holding.

## Pan intent and velocity

`pan.axis` accepts `'auto'` (default), `'x'` or `'y'`. At `axisThreshold`, the larger absolute displacement determines the initial axis. Ties favor x. The default of 0 defers the decision to `threshold` (default 8). An initial mismatch withdraws pan for the session. Both thresholds must be met before `panStart`.

Pan events carry `isIntentional: true` and the first decision as `initialDirection`. In auto mode, `axis` follows total displacement. A specified axis or `shouldLockAxis: true` fixes the axis and restricts `direction` to that component of the frame delta. Locking defaults to `false`. Both components of `movement` and `delta` remain available. The platform controls native scrolling.

`MotionEvent.velocity` and swipe recognition still use average velocity. `instantaneousVelocity` measures the frame delta per millisecond and `speed` is its magnitude. `direction` reports `left`, `right`, `up`, `down` or `none` at rest. `releaseVelocity` smooths each component by elapsed time and resets it on reversal. Two identical positions at least 60 ms apart clear momentum. Equal timestamps give zero instantaneous velocity and retain the last release estimate.

Managers returned by `createManager` and the root `createGesture` accept `disable('pan')` and `enable('pan')`. Use a registered plugin name, e.g. `tap` controls all three tap events. Changing membership cancels the entire session, clears pending tasks and takes effect on the next press. Repeating the same named setting preserves the session. `pause()` and `resume()` alias `disable()` and `enable()` without arguments and preserve individual exclusions.

`gesture.updateOptions({ pan: { threshold: 12 } })` updates registered recognizers by name. Plain objects merge one level deep, so an existing `pan.axis` stays in effect. With `tap` installed, use `doubleTap` for matching limits. Set plugins, rules, callbacks, clock and coordinate mapping at creation. Use `subscribe()` to manage subscriptions.

Changed fields cancel the current session and clear pending work, including single taps and holds. New settings apply on the next press. Empty or unchanged updates preserve the session. Subscriptions, pause state and disabled plugins survive. All plugins run `setup` again, so read extensions from `gesture.extensions` after the update.

Unknown option names throw. If setup fails, the previous settings and session remain usable. Calls to `updateOptions()` after destruction have no effect.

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

Read `TouchPoint.pressure` and optional `TouchPoint.pen` in `onInput`. Pen `tiltX`, `tiltY` and `twist` use degrees. Barrel pressure (`tangentialPressure`) ranges from −1 to 1. The DOM adapter fills missing pen axes with zero. Mapping, recording and replay preserve these fields.

Import `bindTrackpad(target, listener, options?)` from `one-touch/dom`. The listener receives a `TrackpadSample` and the original `WheelSample`. Scrolling produces `deltaX` and `deltaY` in CSS pixels (16 per line, 800 per page) with `scale` equal to 1. Ctrl+wheel from a pinch or mouse wheel yields zero translation. Multiply zoom by `scale` around `clientX` and `clientY`. Call the returned cleanup on unmount.

In `createNestedGesture`, `accepts(frame, delta)` can return a boolean or the signed displacement to consume. Each component must lie between zero and its input component. At 40 px with a 50 px limit, return `{ x: 10, y: 0 }` for a 30 px rightward move. The child receives a boundary move and cancellation. The parent starts there and receives the remaining 20 px in the same frame. Set both `pan.threshold` values to 0 for immediate feedback. Keep committed offsets on handoff. By default, priority resets on the next press. Calling `cancel()` clears pending work in every candidate.

Import `consumeScroll` from `one-touch/dom` or `@one-touch/dom`. Use `accepts: (_, delta) => consumeScroll(element, delta, 'y')` on a scroll candidate. It updates the scroll offset synchronously and returns consumed finger movement in CSS pixels. Omit the axis to follow the dominant direction or pass `'x'` or `'y'` to yield perpendicular drags. It suppresses cross-axis jitter while scrolling and passes excess movement to the next candidate at an edge. Use nonnegative scroll offsets, disable smooth scrolling and set `touchAction: 'none'` for manual coordination. Apply the scroll only once. For browser-controlled vertical scrolling, set `pan-y` before contact and reserve vertical movement in the router’s `native` callback.

Use `createNestedGesture(candidates, native, { reselectOnDirectionChange: true })` to reconsider higher priorities on reversal or a dominant axis change. Pass `undefined` for an unused native callback. The default is one-way handoff. A parent stays active if higher priorities decline. Native reservation lasts until release. A synthetic start marks `isHandoff` to suppress taps and holds. Reset attempts every candidate before rethrowing the first cleanup error.

`consumeScroll` chooses x on a tie. It accumulates fractional CSS pixels per element and axis, returning excess only at the geometric edge. Pass the original router delta to each scroller. Each press starts fresh, even for a late parent. Stationary moves retain fractions. External scrolling replaces the cached position. Outside the router, send a zero vector once at the start of each press.

In Playground, expand **Recognizers, composition and custom plugin**. Enable `travel`, choose an axis and distance, then compare `race` against `exclusive`, `sequence` or `simultaneous` for two distinct plugins in priority order. Travel fires once at the first qualifying single-finger move. Enable or disable each plugin independently. JSON stores the policy and settings. The generated Vitest file embeds the plugin and asserts payloads, order and times. To adapt the plugin locally edit `examples/vanilla/inspectPreset.ts` and rebuild. Imported JSON selects registered code only. Replay preserves `isHandoff`.

## Input validation and recovery

Both `points` and `changedPoints` require finite x and y, including the last release. Direct `feed` throws `RangeError` for nonfinite coordinates or timestamps before calling `mapPoint`. Mapped coordinates must also be finite. An ID may occur in both lists, but active IDs must be unique. A bare session keeps its last accepted frame on validation failure. If `onInput` throws, the frame has already been accepted. Resume with the same contacts or call `reset()` to discard them.

`normalizeTouch` checks timestamps, coordinates, IDs and supplied pressure for finite numbers. Each list must contain distinct IDs and have a nonnegative safe integer length with no missing contacts. Missing events or lists also fail validation. For invalid `start` and `move`, the session ignores the empty input and keeps the previous frame. Invalid `end` and `cancel` produce an empty cancellation using the last center. The manager clears pending recognition. The input retains the host event in `rawEvent`. Plugin and callback errors still clear the manager session and propagate to the caller.

## Session termination

Bindings compare plain plugin options by their first-level fields using `Object.is`. Replace nested objects and arrays with new references to apply changes. Editing a nested value in place keeps the current installation.

Commit on normal end. A pending `singleTap` can still run. Manual and host cancellation roll back active gestures. `disable()` and `pause()` cancel before suspending input. After `enable()` or `resume()`, start with a new press. A changed `manager.updateOptions()` cancels through the old subscriptions before replacing the runtime. Invalid settings preserve the previous session.

`reset()` and DOM unbind discard pending work silently and allow reuse. `destroy()` permanently stops input without callbacks. Repeated cleanup is safe. Mini game unbind removes listeners and calls `cancel()` in a finally block.

Changing callbacks, reordering option fields or creating a new array with the same plugin instances in the same order preserves contacts and timers. Replacing `mapPoint`, a plugin instance or a threshold silently reinstalls the manager. Plugin order and rule order matter. Switching browser targets silently resets the old binding. Call `gesture.cancel()` before detaching if the UI needs a rollback callback.

When a bare session rejects a release or cancellation during coordinate mapping, `bindGesture` resets the stale contacts and rethrows the original error. If `onInput` throws after a partial release was accepted, the remaining contacts stay active.

## Wheel and mouse input

Both `bindWheel` and `bindTrackpad` accept a third argument of type `WheelOptions`. Listeners are passive by default. If an existing handler calls `preventDefault`, pass `{ passive: false }` and call `event.preventDefault?.()` only when `event.cancelable === true`.

A mouse drag is canceled on element or window blur, a context menu, or a move whose `buttons` mask reports the primary button released. Capture is released. Missing button data and pen or touch moves do not trigger this check.

## Choosing a factory

Use `createSession` and `CoreGestureOptions` from `one-touch/core` to receive frames. The existing core names `createGesture` and `GestureOptions` remain aliases. The root `createGesture` installs the preset. Use `createManager` from `one-touch/manager` to select recognizers.

React and Vue expose `usePluginGesture` alongside `useGesture`. Pass a stable `plugins` tuple to install exactly those recognizers. `PluginGestureOptions` infers callbacks and rule names from the tuple. Tap alone accepts a 9 px move by default. Adding Pan can suppress the same tap.
