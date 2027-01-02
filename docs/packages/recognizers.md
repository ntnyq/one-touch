# @one-touch/recognizers

In [Vue](vue.md) and [React](react.md), callback updates preserve active gestures. Changing thresholds clears active contacts and timers.

Use the registered plugin name in [composition rules](../guide/composition.md). For instance, `createTap()` owns `tap`, `singleTap` and `doubleTap`. Use `tap` to include all three in a rule.

The root `createGesture` installs nine default recognizers. Each event includes the fields of `GestureFrame` from `one-touch/core`.

Call `cancel()` when a page is hidden to interrupt continuous gestures and clear pending single taps. Browser cleanup calls `reset()` to silently clear hold and tap timers. Call `destroy()` on unmount and create a fresh instance on remount.

Recognizers validate and capture settings during setup. Invalid values throw `RangeError` during manager creation or `updateOptions()`. A rejected update preserves the active session. Use `updateOptions()` to change installed thresholds.

- Comparison limits such as distance, speed, tolerance, maximum duration and activation thresholds accept nonnegative numbers including `Infinity`. Use `threshold: 0` for immediate eligibility or `threshold: Infinity` to prevent activation on finite movement.
- Timer delays and `doubleTap.interval` must be finite and nonnegative. `pressRepeat.interval` must be finite and positive. The gaps for `multiTap` and `doubleTapPan` only compare timestamps and accept `Infinity`.
- Pinch requires a finite nonnegative `minScale` and a positive `maxScale` at least as large. The default range is 0 to `Infinity`. Transform limits must each be 1 or 2, with the minimum at most the maximum.
- `edgeSwipe.boundary` accepts any finite coordinate, including negative values. Use a positive safe integer for `multiTap.count` and a safe integer of at least 2 for `multiFingerLongPress.pointers`, `multiFingerTap.pointers`, `multiFingerPan.pointers`, `multiFingerSwipe.pointers`.

Built-in recognizers identify their category in `meta.tags`. Configurable recognizers declare `defaults` and validate settings through `resolveOptions` at installation. For example, `createManager({ plugins: [createPinch({ minScale: 0.5, maxScale: 3 })], options: { pinch: { threshold: 0.1 } } })` sets the threshold to 0.1 and keeps the scale range of 0.5 to 3.

Set `touchAction: 'compute'` to derive scrolling and zoom from enabled recognizers. Use `only: ['pan']` and `pan: { axis: 'x' }` to keep vertical scrolling and viewport pinch zoom. Omit `touchAction` to preserve existing CSS. Explicit CSS values take precedence.

## Exports

Import these names from `@one-touch/recognizers` or `one-touch/recognizers`.

- **Functions** [`createBasicGesture`](../api/basic.md#create-basic-gesture), [`createCircle`](../api/recognizers-path.md#create-circle), [`createPathGesture`](../api/recognizers-path.md#create-path-gesture), [`createDefaultPlugins`](../api/basic.md#create-default-plugins), [`createDoubleTapPan`](../api/recognizers-press.md#create-double-tap-pan), [`createEdgePan`](../api/recognizers-pan.md#create-edge-pan), [`createFlick`](../api/recognizers-pan.md#create-flick), [`createForcePress`](../api/recognizers-press.md#create-force-press), [`createMultiFingerMultiTap`](../api/recognizers-multiple.md#create-multi-finger-multi-tap), [`createPanHold`](../api/recognizers-pan.md#create-pan-hold), [`createEdgeSwipe`](../api/recognizers-pan.md#create-edge-swipe), [`createLongPress`](../api/recognizers-press.md#create-long-press), [`createLongPressPan`](../api/recognizers-press.md#create-long-press-pan), [`createLongPressZoom`](../api/recognizers-press.md#create-long-press-zoom), [`createMultiFingerTransform`](../api/recognizers-multiple.md#create-multi-finger-transform), [`createMultiFingerLongPress`](../api/recognizers-multiple.md#create-multi-finger-long-press), [`createMultiFingerPan`](../api/recognizers-multiple.md#create-multi-finger-pan), [`createMultiFingerSwipe`](../api/recognizers-multiple.md#create-multi-finger-swipe), [`createMultiFingerTap`](../api/recognizers-multiple.md#create-multi-finger-tap), [`createMultiTap`](../api/recognizers-press.md#create-multi-tap), [`createMultiTouch`](../api/recognizers-multiple.md#create-multi-touch), [`createPan`](../api/recognizers-pan.md#create-pan), [`createPinch`](../api/recognizers-transform.md#create-pinch), [`createPressRepeat`](../api/recognizers-press.md#create-press-repeat), [`createRotate`](../api/recognizers-transform.md#create-rotate), [`createSwipe`](../api/recognizers-pan.md#create-swipe), [`createTap`](../api/recognizers-press.md#create-tap), [`createTransform`](../api/recognizers-transform.md#create-transform), [`createTwoFingerPan`](../api/recognizers-transform.md#create-two-finger-pan), [`createTwoFingerTap`](../api/recognizers-transform.md#create-two-finger-tap)
- **Types** [`GestureOptions`](../api/basic.md#gesture-options), [`MotionEvent`](../api/motion-events.md#motion-event), [`PinchEvent`](../api/motion-events.md#pinch-event), [`RotateEvent`](../api/motion-events.md#rotate-event), [`TwoFingerPanEvent`](../api/motion-events.md#two-finger-pan-event), [`TransformEvent`](../api/motion-events.md#transform-event)

`createDefaultPlugins(options?)` returns a readonly tuple of the selected built-ins followed by `options.plugins` in order. `createBasicGesture(options?)` installs them and appends any plugins in `options.plugins`. The returned manager supports `subscribe()` and `extensions`.

Keep built-in shortcuts at the top level and configure additional gestures under `options`. For example, `createBasicGesture({ plugins: [createLongPressPan()], options: { longPressPan: { delay: 350 } }, pan: { threshold: 12 } })` sets the hold delay to 350 ms and the regular pan threshold to 12 input units.

Pass local plugins to `createBasicGesture({ plugins: [counter] })` to infer their settings, callbacks and extensions alongside the preset. Built-in recognizers retain the native input type in their frame payloads.

## API

| Gesture                              | Event type        | Measurements                                                  |
| ------------------------------------ | ----------------- | ------------------------------------------------------------- |
| tap, singleTap, doubleTap, longPress | GestureFrame      | center, duration                                              |
| pan, swipe                           | MotionEvent       | delta, movement, velocity                                     |
| pinch                                | PinchEvent        | scale, deltaScale                                             |
| rotate                               | RotateEvent       | rotation, deltaRotation                                       |
| twoFingerPan                         | TwoFingerPanEvent | delta, movement, velocity of the pair center                  |
| transform                            | TransformEvent    | All motion, scale and rotation fields, translation and matrix |

See the [callback and threshold reference](../guide/api.md). By default, a second finger cancels an active one-finger pan. The three pair gestures activate independently and may run together. Use transform alone to render combined motion so the same movement is applied only once.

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

| Factory                      | Conditions and defaults                                                                                                                                                                                               |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createMultiTap`             | Reset after `count = 3` taps. Each allows `maxDuration = 250` and `tolerance = 10`. Consecutive releases allow `interval = 300` and `distance = 24`.                                                                  |
| `createTwoFingerTap`         | Fingers must overlap and may lift separately. Defaults are `maxDuration = 250` from first down to last up and `tolerance = 10` per finger throughout.                                                                 |
| `createMultiFingerLongPress` | Require `pointers = 2` contacts for `delay = 500` ms. Each contact must stay within `tolerance = 10` of its own starting position.                                                                                    |
| `createMultiFingerTap`       | `pointers = 2`. All contacts must overlap. Allow `maxDuration = 250` ms from first down to last up and `tolerance = 10` from each finger's origin.                                                                    |
| `createMultiFingerPan`       | `pointers = 2`. Measure from the centroid when the full group forms. Start on a move reaching `threshold = 8`.                                                                                                        |
| `createMultiFingerSwipe`     | `pointers = 2`, minimum two. Each displacement projected onto the group direction must meet the swipe limits. The centroid retains lifted positions.                                                                  |
| `createEdgeSwipe`            | Choose `left` (default), `right`, `top` or `bottom` for `edge`. Start within `inset = 24` inside `boundary = 0`. Inward movement must exceed sideways drift. Supply the actual coordinate for right and bottom edges. |
| `createPressRepeat`          | Fire after `delay = 500` and every `interval = 100` thereafter. Use a positive interval. Stop on movement beyond `tolerance = 10`, release or interruption.                                                           |
| `createLongPressPan`         | Allow `tolerance = 10` during `delay = 500`. Start fires on timeout, then movement is unrestricted.                                                                                                                   |
| `createDoubleTapPan`         | The first tap follows the individual multiTap limits. Press again within 300 ms and 24 units of release, then move at least `threshold = 8`.                                                                          |

Both swipes default to `distance = 30`, `velocity = 0.3` and `maxDuration = 500`. Taps and repeats deliver a `GestureFrame`. Repeats reuse the latest input frame. Swipes and drags deliver a `MotionEvent`. Drags emit Start, updates under the plugin name, then End or Cancel.

### Three-finger tap, long press and pan

Fingers can land separately. `pointers` counts overlapping contacts. Use `multiTap.count` for successive taps. Tap measures each finger from its own starting position. Pan measures the centroid from full overlap. Both can fire even when tap tolerance is below the pan threshold. In this example, `createRaceRule` lets the first of the three recognizers to emit an event win.

```ts
import { createGesture } from 'one-touch'
import { createRaceRule } from 'one-touch/manager'
import {
  createMultiFingerLongPress,
  createMultiFingerPan,
  createMultiFingerTap,
} from 'one-touch/recognizers'

const gesture = createGesture({
  plugins: [
    createMultiFingerTap({ pointers: 3, tolerance: 4 }),
    createMultiFingerLongPress({ pointers: 3, tolerance: 4 }),
    createMultiFingerPan({ pointers: 3 }),
  ],
  rules: [
    createRaceRule('multiFingerTap', 'multiFingerPan', 'multiFingerLongPress'),
  ],
  onMultiFingerLongPress: frame => console.log(frame.center),
  onMultiFingerTap: frame => console.log(frame.duration),
  onMultiFingerPanStart: event => console.log(event.center),
  onMultiFingerPan: event => console.log(event.movement),
  onMultiFingerPanEnd: event => console.log(event.movement),
  onMultiFingerPanCancel: () => console.log('cancel'),
})
```

A long press emits `multiFingerLongPress` once with the latest `GestureFrame`. Early release, extra or replaced contacts, excess movement and cancellation stop the timer.

By default, a long press suppresses `multiFingerTap` and `twoFingerTap` for that session. This suppression applies only when both the hold and the corresponding tap recognizer are outside composition rules. Each grouped recognizer has independent state. If only tap and pan race, a tap can still fire after a long press.

Tap fires on the last release. Pan ends on the first release and includes the lifted coordinates from `changedPoints` in the final movement. Extra or replaced contacts and system interruptions cancel an active pan. Reordering contacts is safe.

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

Managers returned by `createManager` and the root `createGesture` accept `disable('pan')` and `enable('pan')`. Use a registered plugin name, e.g. `tap` controls all three tap events. Changing membership cancels the entire session, clears pending tasks and takes effect on the next press. Repeating the same named setting preserves the session. Call `disable()` to stop all input. Call `enable()` to accept new presses while keeping individually disabled plugins off.

`gesture.updateOptions({ pan: { threshold: 12 } })` updates registered recognizers by name. Plain objects merge one level deep, so an existing `pan.axis` stays in effect. With `tap` installed, call `updateOptions({ tap: { doubleTap: { distance: 16 } } })` to change the distance while preserving the interval. Set plugins, rules, callbacks, clock and coordinate mapping at creation. Use `subscribe()` to manage subscriptions.

Changed fields cancel the current session and clear pending work, including single taps and holds. New settings apply on the next press. Empty or unchanged updates preserve the session. Subscriptions, pause state and disabled plugins survive. All plugins run `setup` again, so read extensions from `gesture.extensions` after the update.

## Contact transitions

The preset includes `createMultiTouch` under the name `multiTouch`. It emits `multiTouchStart` on reaching two contacts and `multiTouchEnd` on falling below two, including cancellation. Both deliver the current `GestureFrame` without a movement threshold. A change from two to three contacts keeps the same interval.

A start marked `isHandoff` can activate pan, swipe and transform. Tap, double tap, multi-tap, two-finger tap, edge swipe and hold recognizers require a physical press. Custom press plugins should reject a marked start until the next session.

On release, supply the remaining contacts in `points` and the lifted contacts at their final coordinates in `changedPoints`. The transform measures the previous IDs once before rebasing on the survivors. Apply the final matrix in `onTransformEnd` as well as `onTransform`. Active pinch, rotation and two-finger pan gestures include this last step in their end events. A replacement contact starts a new baseline.

## Swipe filters and optional gestures

`swipe.direction` accepts `left`, `right`, `up` or `down`. Omit it to allow all directions. `axis` accepts `auto` (default), `x` or `y`. At release the dominant axis follows total displacement, with horizontal winning ties. `maxAngle` limits deviation from that axis to 0–45 degrees (default 45). All filters must match. `minDuration` defaults to 0 ms and cannot exceed `maxDuration`. Actual duration must be positive.

`twoFingerTap` and `multiFinger*` accept `maxPressInterval` between first and last press. Two-finger taps, multi-finger taps, repeated group taps and multi-finger swipes also accept `maxReleaseInterval` between first and last lift. Both limits are inclusive milliseconds and default to `Infinity`.

Import `createEdgePan`, `createFlick`, `createForcePress`, `createMultiFingerMultiTap`, `createPanHold` from `@one-touch/recognizers` and register them in `plugins`. The default preset keeps its nine plugins.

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
- `pan.resumeAfterMultiTouch` defaults to `false`. Enable it to start a new drag segment when one finger remains after multi-touch interrupted the drag. Displacement, velocity, axis and activation delay restart at the surviving position. The next qualifying move emits `panStart` followed by `pan`. If `maxPointers` allows the original primary finger to keep dragging, its baseline stays unchanged. Also set top-level `pointerCancel: 'contact'` to resume after cancellation.
- `pan.filterTaps` defaults to false. Enable it to require travel strictly beyond the shared `tap.tolerance` (10 without shared tap state). `pan.velocityWindow` controls only pan release smoothing (60 ms by default, 0 disables smoothing). Both time settings require finite nonnegative values.
- `tap.minDuration` is inclusive, defaults to 0 ms and cannot exceed `maxDuration`. It also applies to `multiTap`, the first tap of `doubleTapPan`, `twoFingerTap`, `multiFingerTap` and `multiFingerMultiTap`. Each tap is timed separately from first press to final release.
- `swipe.velocityMode` compares average speed by default (`'average'`). Choose `'release'` to compare release speed. Direction still follows cumulative travel. Both velocity fields remain available.

## Hold zoom and multi-finger transforms

Register either recognizer in `plugins`. Each emits `Start`, updates without a suffix, `End` and `Cancel`. Restore the initial view on cancellation.

- `createLongPressZoom()` waits for one finger for 500 ms (`delay`) within 10 input units (`tolerance`). Activation fixes `origin` and starts `scale` at 1. Moving up 100 units (`distancePerDoubling`) doubles the scale. Moving down the same distance halves it. `deltaScale` is the ratio to the previous scale. Apply the final scale on release. Another finger cancels zoom. Use a competition rule to choose between pan and zoom.
- `createMultiFingerTransform()` waits for exactly 3 contacts (`pointers`, minimum 2). `maxPressInterval` defaults to unlimited. Starting at full overlap, centroid motion supplies translation and a least-squares fit across all contacts supplies uniform scale and rotation. The first lift includes the released position and ends tracking. Added or replaced fingers cancel it. Apply each `matrix` to the view at activation.

```ts
import {
  createBasicGesture,
  createLongPressZoom,
  createMultiFingerTransform,
} from 'one-touch/recognizers'

const gesture = createBasicGesture({
  plugins: [createLongPressZoom(), createMultiFingerTransform()],
  onLongPressZoom: ({ origin, scale }) => console.log(origin, scale),
  onMultiFingerTransform: ({ matrix }) => console.log(matrix),
})
gesture.destroy()
```

For a failed swipe, the trace reason identifies interruption, duration, distance, speed, axis, direction or angle limits.

## Single-contact strokes

Register these plugins from `one-touch/recognizers` or `@one-touch/recognizers`. Both include the release coordinate and emit once on a match. Cancellation, contact replacement, another finger or more than 2048 points after removing consecutive duplicates rejects the stroke.

- `createCircle()` uses the bounds center and a quarter of the sum of width and height as the radius. `minRadius` defaults to 12 input units. The endpoint gap `maxGap` and radial deviation `maxDeviation` default to 0.5 and 0.18 times the radius. Adjacent samples must span at most 60°, with one net turn within 45° and at most 15° of backtracking. `onCircle` receives `circleCenter`, `radius` and `clockwise` in screen coordinates with positive Y down.
- `createPathGesture({ template })` takes 2 to 2048 ordered finite vertices with positive total length. `minLength` defaults to 24 input units. Both strokes are sampled at 33 equal arc positions, translated to start at zero and scaled to unit length. Matching preserves orientation and drawing order while allowing translation, uniform scaling and variable speed. `onPathGesture` receives the original `pathLength` and normalized RMS `error`. The inclusive `maxError` defaults to 0.06.

```ts
import { createManager } from 'one-touch/manager'
import { createCircle, createPathGesture } from 'one-touch/recognizers'

const gesture = createManager({
  plugins: [
    createCircle(),
    createPathGesture({
      template: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
      ],
    }),
  ],
  onCircle: event => console.log(event.clockwise),
  onPathGesture: event => console.log(event.error),
})
```

## Plugin dependencies and subscriptions

`createTap()` exposes `manager.extensions.tap.hasPendingTap()` while a tap awaits double-tap matching. `createLongPress()` exposes `manager.extensions.longPress.isPending()` to check for a scheduled hold. Reading state alone starts no timers. Either an internal subscription or an application listener can request timed recognition.

Use `createMultiTap()` alone or register `[createLongPress(), createMultiTap()]` in that order. The multi-tap recognizer subscribes to `longPress`, so a recognized hold clears the tap count even without an application `onLongPress` listener.

## Plugin registration order

The default preset takes built-in settings such as `pan` at the top level. Only additional plugins belong in `options`, for example `{ plugins: [edge], pan: { threshold: 8 }, options: { edge: { width: 32 } } }`.

Default dispatch order is `tap`, `longPress`, `pan`, `swipe`, `pinch`, `rotate`, `twoFingerPan`, `transform`, `multiTouch`. Pass `only` to select a subset or `[]` to skip all built-ins. Additional `plugins` always follow in declaration order. Duplicate or unknown names, non-array values and settings for excluded recognizers throw. The `tap` recognizer emits `singleTap` and `doubleTap`. Select `tap` and use the top-level `doubleTap` option to configure pair matching.

`createGesture`, `createBasicGesture` and `createDefaultPlugins` check `options.plugins` after the selected built-ins. Use `createManager` for a fully explicit tuple. Required providers and any installed optional providers must precede their consumers. Pass an inline tuple or preserve it with `as const`. TypeScript checks event names and generated callbacks across the tuple, including any preset plugins. The manager checks dynamic arrays and object identity before setup.
