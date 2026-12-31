# @one-touch/recognizers

In [Vue](vue.md) and [React](react.md), callback updates preserve active gestures. Changing thresholds clears active contacts and timers.

Use the registered plugin name in [composition rules](../guide/composition.md). For instance, `createTap()` owns `tap`, `singleTap` and `doubleTap`. Use `tap` to include all three in a rule.

The root `createGesture` installs nine default recognizers. Each event includes the fields of `GestureFrame` from `one-touch/core`.

Call `cancel()` when a page is hidden to interrupt continuous gestures and clear pending single taps. Browser cleanup calls `reset()` to silently clear hold and tap timers. Call `destroy()` on unmount and create a fresh instance on remount.

Recognizers validate and capture settings during setup. Invalid values throw `RangeError` during manager creation or `updateOptions()`. A rejected update preserves the active session. Use `updateOptions()` to change installed thresholds.

- Comparison limits such as distance, speed, tolerance, maximum duration and activation thresholds accept nonnegative numbers including `Infinity`. Use `threshold: 0` for immediate eligibility or `threshold: Infinity` to prevent activation on finite movement.
- Timer delays and `doubleTap.interval` must be finite and nonnegative. `pressRepeat.interval` must be finite and positive. The gaps for `multiTap` and `doubleTapPan` only compare timestamps and accept `Infinity`.
- Pinch requires a finite nonnegative `minScale` and a positive `maxScale` at least as large. The default range is 0 to `Infinity`. Transform limits must each be 1 or 2, with the minimum at most the maximum.
- `edgeSwipe.boundary` accepts any finite coordinate, including negative values. Use a positive safe integer for `multiTap.count` and a safe integer of at least 2 for `multiFingerSwipe.pointers`.

## Exports

Import these names from `@one-touch/recognizers` or `one-touch/recognizers`.

- **Functions** `createBasicGesture`, `createDefaultPlugins`, `createDoubleTapPan`, `createEdgeSwipe`, `createLongPress`, `createLongPressPan`, `createMultiFingerSwipe`, `createMultiTap`, `createMultiTouch`, `createPan`, `createPinch`, `createPressRepeat`, `createRotate`, `createSwipe`, `createTap`, `createTransform`, `createTwoFingerPan`, `createTwoFingerTap`
- **Types** `GestureOptions`, `MotionEvent`, `PinchEvent`, `RotateEvent`, `TwoFingerPanEvent`, `TransformEvent`

Use `createDefaultPlugins(options?)` for the ordered tuple of nine plugins. `createBasicGesture(options?)` installs them and appends any plugins in `options.plugins`. The returned manager supports `subscribe()` and `extensions`.

Configure optional and default gestures at the top level. For example, `createBasicGesture({ plugins: [createLongPressPan()], longPressPan: { delay: 350 }, pan: { threshold: 12 } })` sets the hold delay to 350 ms and the regular pan threshold to 12 input units.

## API

| Gesture                              | Event type        | Measurements                                                  |
| ------------------------------------ | ----------------- | ------------------------------------------------------------- |
| tap, singleTap, doubleTap, longPress | GestureFrame      | center, duration                                              |
| pan, swipe                           | MotionEvent       | delta, movement, velocity                                     |
| pinch                                | PinchEvent        | scale, deltaScale                                             |
| rotate                               | RotateEvent       | rotation, deltaRotation                                       |
| twoFingerPan                         | TwoFingerPanEvent | delta, movement, velocity of the pair center                  |
| transform                            | TransformEvent    | All motion, scale and rotation fields, translation and matrix |

See the [callback and threshold reference](../guide/api.md). A second finger cancels an active one-finger pan. The three pair gestures activate independently and may run together. Use transform alone to render combined motion so the same movement is applied only once.

## Example

One move doubles the span, rotates the pair clockwise by 90° and shifts its center by (15, 10).

```ts
import { createBasicGesture } from 'one-touch/recognizers'

const gesture = createBasicGesture({
  pinch: { threshold: 0.02, minScale: 0.5, maxScale: 4 },
  rotate: { threshold: 3 },
  twoFingerPan: { threshold: 8 },
  onPinch: event => console.log(event.scale),
  onRotate: event => console.log(event.rotation),
  onTwoFingerPan: event => console.log(event.movement),
})
const start = [
  { id: 1, x: 0, y: 0 },
  { id: 2, x: 10, y: 0 },
]
const move = [
  { id: 1, x: 20, y: 0 },
  { id: 2, x: 20, y: 20 },
]
gesture.feed({
  type: 'start',
  timeStamp: 0,
  points: start,
  changedPoints: start,
})
gesture.feed({ type: 'move', timeStamp: 16, points: move, changedPoints: move })
gesture.destroy()
```

Use the same thresholds and listeners during playback. Long press and delayed tap matching depend on subscriptions or competition. See [Recording, playback and debugging](devtools.md).

## Opt-in touch gestures

Select these factories with `createManager({ plugins: [...] })` or append them to the preset with `createGesture({ plugins: [...] })`. Recognizers emit independently. Use composition rules when handling both ordinary and advanced dragging. Times are milliseconds, distances use input coordinates and speeds use units per millisecond.

| Factory                  | Conditions and defaults                                                                                                                                                                                               |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createMultiTap`         | Reset after `count = 3` taps. Each allows `maxDuration = 250` and `tolerance = 10`. Consecutive releases allow `interval = 300` and `distance = 24`.                                                                  |
| `createTwoFingerTap`     | Fingers must overlap and may lift separately. Defaults are `maxDuration = 250` from first down to last up and `tolerance = 10` per finger throughout.                                                                 |
| `createMultiFingerSwipe` | `pointers = 2`, minimum two. Each displacement projected onto the group direction must meet the swipe limits. The centroid retains lifted positions.                                                                  |
| `createEdgeSwipe`        | Choose `left` (default), `right`, `top` or `bottom` for `edge`. Start within `inset = 24` inside `boundary = 0`. Inward movement must exceed sideways drift. Supply the actual coordinate for right and bottom edges. |
| `createPressRepeat`      | Fire after `delay = 500` and every `interval = 100` thereafter. Use a positive interval. Stop on movement beyond `tolerance = 10`, release or interruption.                                                           |
| `createLongPressPan`     | Allow `tolerance = 10` during `delay = 500`. Start fires on timeout, then movement is unrestricted.                                                                                                                   |
| `createDoubleTapPan`     | The first tap follows the individual multiTap limits. Press again within 300 ms and 24 units of release, then move at least `threshold = 8`.                                                                          |

Both swipes default to `distance = 30`, `velocity = 0.3` and `maxDuration = 500`. Taps and repeats deliver a `GestureFrame`. Repeats reuse the latest input frame. Swipes and drags deliver a `MotionEvent`. Both drags emit Start, updates under the plugin name, then End or Cancel.

### Reordering and one-handed zoom

Drag the first row in a list of 40-unit rows. Release commits the order and cancellation leaves it unchanged. On a separate surface, drag up on the second press to zoom in and down to zoom out.

```ts
import { createManager } from 'one-touch/manager'
import { clamp } from 'one-touch/physics'
import { createDoubleTapPan, createLongPressPan } from 'one-touch/recognizers'

const rows = ['A', 'B', 'C']
const list = createManager({
  plugins: [createLongPressPan()],
  onLongPressPanEnd({ movement }) {
    const index = clamp(Math.round(movement.y / 40), 0, rows.length - 1)
    rows.splice(index, 0, ...rows.splice(0, 1))
  },
})

let scale = 1
let initial = 1
const image = createManager({
  plugins: [createDoubleTapPan()],
  onDoubleTapPanStart() {
    initial = scale
  },
  onDoubleTapPan({ movement }) {
    scale = clamp(initial * 2 ** (-movement.y / 150), 0.5, 8)
  },
  onDoubleTapPanCancel() {
    scale = initial
  },
})
```

## Threshold units

`createBasicGesture({ mapPoint })` measures movement, distances and thresholds in mapped units. For example, halving both axes makes a 16 px drag reach a pan threshold of 8. Velocity uses mapped units per millisecond.

## Integration and upgrades

To add a gesture outside the default set, import its factory and register the returned plugin. For example, `createBasicGesture({ plugins: [createPressRepeat()] })` enables repeat events.

[Release checks and compatibility](../develop/release.md)

## Pan intent and velocity

`pan.axis` accepts `'auto'` (default), `'x'` or `'y'`. At `axisThreshold`, the larger absolute displacement determines the initial axis. Ties favor x. The default of 0 defers the decision to `threshold` (default 8). An initial mismatch withdraws pan for the session. Both thresholds must be met before `panStart`.

`transform.shouldPreserveMotion` defaults to `true` and retains accumulated motion across contact changes. Set it to `false` to restart the transform when contacts change.

Pan events carry `isIntentional: true` and the first decision as `initialDirection`. In auto mode, `axis` follows total displacement. A specified axis or `shouldLockAxis: true` fixes the axis and restricts `direction` to that component of the frame delta. Locking defaults to `false`. Both components of `movement` and `delta` remain available. The platform controls native scrolling.

`MotionEvent.velocity` and swipe recognition still use average velocity. `instantaneousVelocity` measures the frame delta per millisecond and `speed` is its magnitude. `direction` reports `left`, `right`, `up`, `down` or `none` at rest. `releaseVelocity` smooths each component by elapsed time and resets it on reversal. Two identical positions at least 60 ms apart clear momentum. Equal timestamps give zero instantaneous velocity and retain the last release estimate.

Managers returned by `createManager` and the root `createGesture` accept `disable('pan')` and `enable('pan')`. Use a registered plugin name, e.g. `tap` controls all three tap events. Changing membership cancels the entire session, clears pending tasks and takes effect on the next press. Repeating the same named setting preserves the session. `pause()` and `resume()` alias `disable()` and `enable()` without arguments and preserve individual exclusions.

`gesture.updateOptions({ pan: { threshold: 12 } })` updates registered recognizers by name. Plain objects merge one level deep, so an existing `pan.axis` stays in effect. With `tap` installed, use `doubleTap` for matching limits. Set plugins, rules, callbacks, clock and coordinate mapping at creation. Use `subscribe()` to manage subscriptions.

Changed fields cancel the current session and clear pending work, including single taps and holds. New settings apply on the next press. Empty or unchanged updates preserve the session. Subscriptions, pause state and disabled plugins survive. All plugins run `setup` again, so read extensions from `gesture.extensions` after the update.

## Contact transitions

The preset includes `createMultiTouch` under the name `multiTouch`. It emits `multiTouchStart` on reaching two contacts and `multiTouchEnd` on falling below two, including cancellation. Both deliver the current `GestureFrame` without a movement threshold. A change from two to three contacts keeps the same interval.

A start marked `isHandoff` can activate pan, swipe and transform. Tap, double tap, multi-tap, two-finger tap, edge swipe and hold recognizers require a physical press. Custom press plugins should reject a marked start until the next session.

On release, supply the remaining contacts in `points` and the lifted contacts at their final coordinates in `changedPoints`. The transform measures the previous IDs once before rebasing on the survivors. Apply the final matrix in `onTransformEnd` as well as `onTransform`. Active pinch, rotation and two-finger pan gestures include this last step in their end events. A replacement contact starts a new baseline.
