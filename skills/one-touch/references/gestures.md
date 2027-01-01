# Gesture decisions

The root preset covers tap, long press, pan, swipe, pinch, rotation, two-finger pan, transform and multi-touch transitions. Verify defaults against the installed release. Distances follow mapped input units, time is in ms.

| Goal                       | Decision                                                                                                                                                                                |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Immediate release feedback | `onTap` can run before a second tap. Default `tap.maxDuration` is 250 and `tap.tolerance` is 10.                                                                                        |
| Mutually exclusive actions | Pair `onSingleTap` and `onDoubleTap`. The first action waits for the matching window (default `doubleTap.interval` 300, `distance` 24) or an incompatible tap.                          |
| Hold                       | `onLongPress` defaults to delay 500 and tolerance 10. A recognized hold suppresses tap. Test cancellation just before the deadline.                                                     |
| Drag                       | `pan.threshold` defaults to 8. Set `axis: 'x'` for horizontal intent and `shouldLockAxis: true` to keep the initial axis through direction changes.                                     |
| Swipe                      | `onSwipe` is decided at release (default distance 30, velocity 0.3 units/ms, max duration 500). A pan and swipe can both fire.                                                          |
| Multiple contacts          | `gesture.once('multiTouchStart', listener)` observes one transition to at least two contacts. `multiTouchEnd` also covers cancellation. For a custom set register `createMultiTouch()`. |

The first `onPan` delta excludes movement before activation. A drag from 0 through 5 and 9 to 12 px on release has a first delta of 4 px at the default threshold. Render the committed position plus `movement` and commit the final `movement` in `onPanEnd`. Restore the committed position on cancellation. A second finger cancels an active single-finger pan. Clear temporary state on `onPanCancel`. Use signed `releaseVelocity` for flicks.

- [Carousel](../examples/carousel.ts) takes a stationary frame, positive slide count and a render callback receiving fractional indices. For equal-width slides translate the track by `-index * frame.clientWidth` pixels. The example advances at most one slide after one third of a width or a same-direction flick at 0.5 px/ms.
- [Swipe row](../examples/swipeToDelete.ts) takes movable content, a measurable delete button positioned behind it on the right and a delete callback. Swiping reveals the action. Only button activation invokes it. Provide undo in the app and dispose the binding before removing the row. Use one binding per row.

Both mount functions return cleanup functions. Exercise short reversals, slow drags, fast flicks and a second finger before release.

## Live settings

Plugins declaring `defaults` shallow-merge plain objects in increasing precedence order from `defaults` to factory `options`, manager settings and `updateOptions()` patches. Fields set to `undefined` are skipped. Explicit `0` and `false` are preserved. Nested values are replaced as a whole by default. The tap plugin uses `mergeOptions` to merge `tap.doubleTap.interval` and `tap.doubleTap.distance` independently. Without `defaults`, manager settings still replace the entire factory value at creation and subsequent patches shallow-merge plain objects.

Bindings compare plain plugin options by their first-level fields using `Object.is`. For an explicit tap registration, bindings also compare `options.tap.doubleTap.interval` and `distance` by value. Replace other nested objects and arrays with new references to apply changes.

When scheduling a host timer, the manager throws `RangeError` for delays above 2,147,483,647 ms. An injected `clock` can support longer finite delays.

Recognizers validate and capture settings during setup. Invalid values throw `RangeError` during manager creation or `updateOptions()`. A rejected update preserves the active session. Use `updateOptions()` to change installed thresholds.

- Comparison limits such as distance, speed, tolerance, maximum duration and activation thresholds accept nonnegative numbers including `Infinity`. Use `threshold: 0` for immediate eligibility or `threshold: Infinity` to prevent activation on finite movement.
- Timer delays and `doubleTap.interval` must be finite and nonnegative. `pressRepeat.interval` must be finite and positive. The gaps for `multiTap` and `doubleTapPan` only compare timestamps and accept `Infinity`.
- Pinch requires a finite nonnegative `minScale` and a positive `maxScale` at least as large. The default range is 0 to `Infinity`. Transform limits must each be 1 or 2, with the minimum at most the maximum.
- `edgeSwipe.boundary` accepts any finite coordinate, including negative values. Use a positive safe integer for `multiTap.count` and a safe integer of at least 2 for `multiFingerLongPress.pointers`, `multiFingerTap.pointers`, `multiFingerPan.pointers` and `multiFingerSwipe.pointers`.

```ts
import { createGesture } from 'one-touch'

const gesture = createGesture({ pan: { axis: 'x' } })
gesture.updateOptions({
  pan: { threshold: 12 },
  tap: { doubleTap: { interval: 240 } },
})
```

Plain settings merge one level deep, retaining the axis. Update only installed recognizers. `tap` owns `doubleTap`. A real change cancels active input and pending singles and holds, then runs plugin setup again. Read `gesture.extensions` again. Empty or unchanged settings preserve the session. Use `subscribe` for listener changes and call the returned function to unsubscribe. Replace the manager to change plugins, rules, clock or mapping. In frameworks update `useGesture` options.

Use `disable('pan')` and `enable('pan')` for a single recognizer or `disable()` and `enable()` for all input. Enabling input preserves individually disabled plugins. Changes in participation interrupt the session. Settings updates retain exclusions, pause state and subscriptions.

The default `createGesture` installs the preset. Use `createManager` with explicit factories to reduce the bundle. Runtime `disable()` keeps the code. With a 9 px move before release, the default 8 px Pan suppresses Tap even if only Tap has a listener. Tap alone accepts up to 10 px. With the same displacement reported only at release, both configurations emit Tap.

## Fixed contact counts

Import `createMultiFingerTap`, `createMultiFingerLongPress` and `createMultiFingerPan` from `one-touch/recognizers`. Register them in `plugins` with `{ pointers: 3 }` for three fingers. All three default to two. Long press starts timing at full overlap. After `delay` (500 ms), `onMultiFingerLongPress` receives the latest frame once. Each finger must stay within `tolerance` (10 units) of its own origin.

Tap requires overlap and fires on the last release. Pan measures from full overlap and ends on the first lift. Apply the final `movement` in `onMultiFingerPanEnd` and discard the preview in `onMultiFingerPanCancel`. Extra or replaced contacts cancel an active drag.

Tap measures from each finger's own origin, so staggered starts can trigger both tap and pan even when tap tolerance is below the pan threshold. Long press suppresses `multiFingerTap` and `twoFingerTap` only when the hold and the corresponding tap recognizer are both outside composition rules. To allow only the first gesture to fire, import `createRaceRule` from `one-touch/manager` and set `rules: [createRaceRule('multiFingerTap', 'multiFingerPan', 'multiFingerLongPress')]`. Include `twoFingerTap` in the same rule if it is registered and must also compete.

## Swipe filters and optional gestures

Import `createEdgePan`, `createFlick`, `createForcePress`, `createMultiFingerMultiTap`, `createPanHold` from `one-touch/recognizers` and register them in `plugins`. The default preset keeps its nine plugins.

`swipe.direction` accepts `left`, `right`, `up` or `down`. Omit it to allow all directions. `axis` accepts `auto` (default), `x` or `y`. At release the dominant axis follows total displacement, with horizontal winning ties. `maxAngle` limits deviation from that axis to 0–45 degrees (default 45). All filters must match. `minDuration` defaults to 0 ms and cannot exceed `maxDuration`. Actual duration must be positive.

`twoFingerTap` and `multiFinger*` accept `maxPressInterval` between first and last press. Two-finger taps, multi-finger taps, repeated group taps and multi-finger swipes also accept `maxReleaseInterval` between first and last lift. Both limits are inclusive milliseconds and default to `Infinity`.

| Factory                     | Options and events                                                                                                                                                                                                                                                                         |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `createFlick`               | Fires `onFlick` when the magnitude of `releaseVelocity` is positive and reaches `velocity` (default 0.5 units/ms). No minimum travel.                                                                                                                                                      |
| `createEdgePan`             | Defaults to `edge: 'left'`, `boundary: 0`, `inset: 24`, `threshold: 8`. Inward travel from the strip must reach the threshold and exceed transverse travel. Emits `onEdgePanStart`, `onEdgePan`, then `onEdgePanEnd` or `onEdgePanCancel`. Supply the actual boundary for right or bottom. |
| `createPanHold`             | After `threshold: 8` units of travel, fires `onPanHold` once after `delay: 500` ms at rest. Moving beyond `tolerance: 4` restarts the timer at the new position.                                                                                                                           |
| `createForcePress`          | Fires `onForcePress` once when one contact reaches `pressure: 0.75`. Set a threshold above 0 and at most 1. Missing pressure never activates.                                                                                                                                              |
| `createMultiFingerMultiTap` | Defaults to `pointers: 2`, `count: 2`, `maxDuration: 250` ms per tap and `tolerance: 10` per finger. Consecutive final lifts must be within `interval: 300` ms and final centroids within `distance: 24`. Resets the count after `onMultiFingerMultiTap`.                                  |

The first three deliver `MotionEvent`. The last two deliver `GestureFrame`.

## Pan, tap and swipe options

- `pan.threshold` defaults to 8 units of radial travel. With `[x, y]`, the absolute dominant component must reach its corresponding threshold. Horizontal wins ties. `doubleTapPan.threshold` supports both forms.
- `pan.axisAngle` limits deviation at the initial axis decision to 0–45 degrees (default 45). Excess deviation rejects the drag for this session. `activationDelay` defaults to 0 ms. Activation requires a qualifying move at or after the delay.
- `pan.maxPointers` defaults to 1 and must be a positive safe integer. When additional fingers are allowed, the first finger supplies the center and motion. Exceeding the limit or lifting the first finger while others remain cancels an active drag.
- `pan.filterTaps` defaults to false. Enable it to require travel strictly beyond the shared `tap.tolerance` (10 without shared tap state). `pan.velocityWindow` controls only pan release smoothing (60 ms by default, 0 disables smoothing). Both time settings require finite nonnegative values.
- `tap.minDuration` is inclusive, defaults to 0 ms and cannot exceed `maxDuration`. It also applies to `multiTap`, the first tap of `doubleTapPan`, `twoFingerTap`, `multiFingerTap` and `multiFingerMultiTap`. Each tap is timed separately from first press to final release.
- `swipe.velocityMode` compares average speed by default (`'average'`). Choose `'release'` to compare release speed. Direction still follows cumulative travel. Both velocity fields remain available.

## Hold zoom and multi-finger transforms

Register either recognizer in `plugins`. Each emits `Start`, updates without a suffix, `End` and `Cancel`. Restore the initial view on cancellation.

- `createLongPressZoom()` waits for one finger for 500 ms (`delay`) within 10 input units (`tolerance`). Activation fixes `origin` and starts `scale` at 1. Moving up 100 units (`distancePerDoubling`) doubles the scale. Moving down the same distance halves it. `deltaScale` is the ratio to the previous scale. Apply the final scale on release. Another finger cancels zoom. Use a competition rule to choose between pan and zoom.
- `createMultiFingerTransform()` waits for exactly 3 contacts (`pointers`, minimum 2). `maxPressInterval` defaults to unlimited. Starting at full overlap, centroid motion supplies translation and a least-squares fit across all contacts supplies uniform scale and rotation. The first lift includes the released position and ends tracking. Added or replaced fingers cancel it. Apply each `matrix` to the view at activation.

## Single strokes

Install `createCircle()` or `createPathGesture({ template })` from `one-touch/recognizers` in the manager's plugin tuple. Handle `onCircle` or `onPathGesture` on release. Use a circle for arbitrary starting angles. For a directed stroke, supply ordered points with positive total length. Matching normalizes position and scale while retaining orientation. Inspect `error` against `maxError` (0.06) and `pathLength` against `minLength` (24 input units). Include the release coordinate and keep strokes within 2048 points.
