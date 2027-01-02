# @one-touch/core

Framework components access these session methods through `gesture` on the [binding](bindings.md). Replacing the element clears old contacts.

Use `frame.isLast` for [composition](../guide/composition.md). A partial release still has active contacts. Read positions from the frame snapshot when an exclusive rule delays delivery.

Use `one-touch/core` to track contacts without gesture recognition. Forward all phases from the same surface using one coordinate system and clock.

Import `INPUT_TYPE` from `one-touch/core` for the four phases `start`, `move`, `end` and `cancel`. For example, `normalizeTouch(INPUT_TYPE.start, event, [])` admits only contacts starting in this area.

## Exports

Import these names from `@one-touch/core` or `one-touch/core`.

- **Functions** [`createSession`](../api/core.md#create-session), [`normalizeTouch`](../api/core.md#normalize-touch)
- **Constants** [`INPUT_TYPE`](../api/core.md#input-type)
- **Types** [`CoreGestureOptions`](../api/core.md#core-gesture-options), [`GestureFrame`](../api/core.md#gesture-frame), [`GestureInput`](../api/core.md#gesture-input), [`GestureInstance`](../api/core.md#gesture-instance), [`InputType`](../api/core.md#input-type-union), [`Point`](../api/math-geometry.md#point), [`TouchEventLike`](../api/core.md#touch-event-like), [`TouchPoint`](../api/core.md#touch-point)

Use `createSession` and `CoreGestureOptions` from `one-touch/core` to receive frames. The root `createGesture` installs the preset. Use `createManager` from `one-touch/manager` to select recognizers.

## API

Pass `gesture.getState()?.points ?? []` as the third argument to `normalizeTouch` to retain only contacts tracked here and new contacts from this start. Omitting it copies the full active list. Both adapters apply this filter automatically.

- `normalizeTouch(type: InputType, event: TouchEventLike, previous?: readonly TouchPoint[])` returns a `GestureInput`. It copies identifier, clientX, clientY and optional force to id, x, y and pressure. Both touch lists accept array-like objects.
- `createSession<T>({ onInput })` creates a session. `feed(input)` returns the same `GestureFrame<T>` delivered to the callback, or undefined for ignored input. Supply the full active list in `points` and include lifted contacts in `changedPoints`.
- `pointerCancel` defaults to `'session'`. Set `pointerCancel: 'contact'` to retain previously tracked contacts still in `points` and absent from `changedPoints` on a `cancel` frame. A partial cancellation has `isLast: false`. Changes containing only unrelated IDs are ignored. The session ends when no contacts remain, when `changedPoints` is empty or when you call `cancel()`.
- `getState()` returns the active frame. `cancel()` sends a cancellation while `reset()` clears silently. `disable()` cancels and pauses input, `enable()` resumes it and `destroy()` stops it permanently.

## Example

The last frame has no active contacts. Its center comes from the released contact. The session lasts 80 ms.

```ts
import { createSession, normalizeTouch } from 'one-touch/core'

const session = createSession({
  onInput(frame) {
    if (frame.isLast) console.log(frame.center, frame.duration)
  },
})
const point = { identifier: 7, clientX: 4, clientY: 8 }
session.feed(
  normalizeTouch('start', {
    timeStamp: 0,
    touches: [point],
    changedTouches: [point],
  }),
)
session.feed(
  normalizeTouch('end', {
    timeStamp: 80,
    touches: [],
    changedTouches: [point],
  }),
)
session.destroy()
```

Pass `recorder.onInput` to the core session to save accepted frames in contact arrival order. Playback recomputes centers and durations. See [Recording, playback and debugging](devtools.md).

## Input mapping

The session freezes each accepted frame, its center, both contact lists, each contact and its pen data. Copy values before editing them. The original input and `rawEvent` stay under the caller’s control.

`mapPoint` runs once per entry in each list. The same ID can have different coordinates in the two lists. Manual cancellation reuses the mapped coordinates.

Set `CoreGestureOptions.mapPoint?: (point: Point) => Point` to transform both `points` and `changedPoints` before computing the center. The default preserves viewport coordinates. Return finite values or the session throws `RangeError`. The session preserves IDs, pressure and `rawEvent`. Calling `cancel()` reuses the projected snapshot.

[Platform compatibility](../develop/compatibility.md)

## Integration and upgrades

Use `import type { CoreGestureOptions } from 'one-touch/core'` for frame handlers.

[Release checks and compatibility](../develop/release.md)

## Pen data

Read `TouchPoint.pressure` and optional `TouchPoint.pen` in `onInput`. Pen `tiltX`, `tiltY` and `twist` use degrees. Barrel pressure (`tangentialPressure`) ranges from −1 to 1. The DOM adapter fills missing pen axes with zero. Mapping, recording and replay preserve these fields.

A synthetic start with `GestureInput.isHandoff === true` continues an existing drag. The flag is available on the starting `GestureFrame`. Omit it for physical presses. Recording and replay preserve the flag.

## Input validation and recovery

Both `points` and `changedPoints` require finite x and y, including the last release. Direct `feed` throws `RangeError` for nonfinite coordinates or timestamps before calling `mapPoint`. Mapped coordinates must also be finite. An ID may occur in both lists, but active IDs must be unique. A bare session keeps its last accepted frame on validation failure. If `onInput` throws, the frame has already been accepted. Resume with the same contacts or call `reset()` to discard them.

`normalizeTouch` checks timestamps, coordinates, IDs and supplied pressure for finite numbers. Each list must contain distinct IDs and have a nonnegative safe integer length with no missing contacts. Missing events or lists also fail validation. For invalid `start` and `move`, the session ignores the empty input and keeps the previous frame. Invalid `end` and `cancel` produce an empty cancellation using the last center. The manager clears pending recognition. The input retains the host event in `rawEvent`. Plugin and callback errors still clear the manager session and propagate to the caller.
