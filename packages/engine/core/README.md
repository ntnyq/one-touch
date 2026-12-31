<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

# @one-touch/core

English · [简体中文](README.zh-CN.md) · [Documentation](https://one-touch.ntnyq.dev/) · [API and examples](https://one-touch.ntnyq.dev/packages/core)

Track contacts in arrival order without loading gesture recognizers. Supply a complete snapshot of active points after each change.

Install with `pnpm add @one-touch/core`.

Import `INPUT_TYPE` from `@one-touch/core` for the four phases `start`, `move`, `end` and `cancel`. For example, `normalizeTouch(INPUT_TYPE.start, event, [])` admits only contacts starting in this area.

## Exports

Import these names from `@one-touch/core` or `one-touch/core`.

- **Functions** `createGesture`, `createSession`, `normalizeTouch`
- **Constants** `INPUT_TYPE`
- **Types** `CoreGestureOptions`, `GestureFrame`, `GestureInput`, `GestureInstance`, `GestureOptions`, `InputType`, `Point`, `TouchEventLike`, `TouchPoint`

Use `createSession` and `CoreGestureOptions` from `one-touch/core` to receive frames. The existing core names `createGesture` and `GestureOptions` remain aliases. The root `createGesture` installs the preset. Use `createManager` from `one-touch/manager` to select recognizers.

## Example

```ts
import { createSession } from '@one-touch/core'

const session = createSession({ onInput: frame => console.log(frame.center) })
const point = { id: 1, x: 20, y: 40 }
session.feed({
  type: 'start',
  timeStamp: 0,
  points: [point],
  changedPoints: [point],
})
session.cancel()
session.destroy()
```

Pass `recorder.onInput` to the core session to save accepted frames in contact arrival order. Playback recomputes centers and durations. See [Recording, playback and debugging](https://one-touch.ntnyq.dev/packages/devtools).

## Input mapping

Set `CoreGestureOptions.mapPoint?: (point: Point) => Point` to transform both `points` and `changedPoints` before computing the center. By default, the session preserves the input coordinates. Return finite values or the session throws `RangeError`. The session preserves IDs, pressure and `rawEvent`. Calling `cancel()` reuses the projected snapshot.

[Platform compatibility](https://one-touch.ntnyq.dev/develop/compatibility)

## Integration and upgrades

Use `import type { CoreGestureOptions } from 'one-touch/core'` for frame handlers.

[Release checks and compatibility](https://one-touch.ntnyq.dev/develop/release)

## Pen data

Read `TouchPoint.pressure` and optional `TouchPoint.pen` in `onInput`. Pen `tiltX`, `tiltY` and `twist` use degrees. Barrel pressure (`tangentialPressure`) ranges from −1 to 1. The DOM adapter fills missing pen axes with zero. Mapping, recording and replay preserve these fields.

A synthetic start with `GestureInput.isHandoff === true` continues an existing drag. The flag is available on the starting `GestureFrame`. Omit it for physical presses. Recording and replay preserve the flag.

## Input validation and recovery

Both `points` and `changedPoints` require finite x and y, including the last release. Direct `feed` throws `RangeError` for nonfinite coordinates or timestamps before calling `mapPoint`. Mapped coordinates must also be finite. An ID may occur in both lists, but active IDs must be unique. A bare session keeps its last accepted frame on validation failure. If `onInput` throws, the frame has already been accepted. Resume with the same contacts or call `reset()` to discard them.

`normalizeTouch` converts an invalid release or cancellation to an empty cancel frame when coordinates or time are nonfinite or active IDs repeat. A missing list or contact, or a list length outside the nonnegative safe integer range, triggers cancellation in any phase. The session reuses its last center, clears pending recognition and retains the host event in `rawEvent`. A manager clears its session and rethrows the original plugin or callback error.
