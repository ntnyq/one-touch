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

At creation, a top-level plugin option replaces that plugin’s factory settings in full. Later, `updateOptions()` merges plain objects one level deep, including objects with a null prototype. Nested values are replaced as a whole.

Bindings compare plain plugin options by their first-level fields using `Object.is`. Replace nested objects and arrays with new references to apply changes. Editing a nested value in place keeps the current installation.

When scheduling a host timer, the manager throws `RangeError` for delays above 2,147,483,647 ms. An injected `clock` can support longer finite delays.

Recognizers validate and capture settings during setup. Invalid values throw `RangeError` during manager creation or `updateOptions()`. A rejected update preserves the active session. Use `updateOptions()` to change installed thresholds.

- Comparison limits such as distance, speed, tolerance, maximum duration and activation thresholds accept nonnegative numbers including `Infinity`. Use `threshold: 0` for immediate eligibility or `threshold: Infinity` to prevent activation on finite movement.
- Timer delays and `doubleTap.interval` must be finite and nonnegative. `pressRepeat.interval` must be finite and positive. The gaps for `multiTap` and `doubleTapPan` only compare timestamps and accept `Infinity`.
- Pinch requires a finite nonnegative `minScale` and a positive `maxScale` at least as large. The default range is 0 to `Infinity`. Transform limits must each be 1 or 2, with the minimum at most the maximum.
- `edgeSwipe.boundary` accepts any finite coordinate, including negative values. Use a positive safe integer for `multiTap.count` and a safe integer of at least 2 for `multiFingerSwipe.pointers`.

```ts
import { createGesture } from 'one-touch'

const gesture = createGesture({ pan: { axis: 'x' } })
gesture.updateOptions({ pan: { threshold: 12 }, doubleTap: { interval: 240 } })
```

Plain settings merge one level deep, retaining the axis. Update only installed recognizers. `tap` owns `doubleTap`. A real change cancels active input and pending singles and holds, then runs plugin setup again. Read `gesture.extensions` again. Empty or unchanged settings preserve the session. Use `subscribe` for listener changes and call the returned function to unsubscribe. Replace the manager to change plugins, rules, clock or mapping. In frameworks update `useGesture` options.

Use `disable('pan')` and `enable('pan')` for a single recognizer or `pause()` and `resume()` for all input. Changes in participation interrupt the session. Settings updates retain exclusions, pause state and subscriptions.

The default `createGesture` installs the preset. Use `createManager` with explicit factories to reduce the bundle. Runtime `disable()` keeps the code. With a 9 px move before release, the default 8 px Pan suppresses Tap even if only Tap has a listener. Tap alone accepts up to 10 px. With the same displacement reported only at release, both configurations emit Tap.
