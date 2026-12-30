<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

# @one-touch/core

English · [简体中文](README.zh-CN.md) · [Documentation](https://one-touch.ntnyq.dev/) · [API and examples](https://one-touch.ntnyq.dev/packages/core)

Track contacts in arrival order without loading gesture recognizers. Supply a complete snapshot of active points after each change.

Install with `pnpm add @one-touch/core`.

Import `INPUT_TYPE` from `@one-touch/core` for the four phases `start`, `move`, `end` and `cancel`. For example, `normalizeTouch(INPUT_TYPE.start, event, [])` admits only contacts starting in this area.

## Exports

Import these names from `@one-touch/core` or `one-touch/core`.

- **Functions** `createGesture`, `normalizeTouch`
- **Constants** `INPUT_TYPE`
- **Types** `CoreGestureOptions`, `GestureFrame`, `GestureInput`, `GestureInstance`, `GestureOptions`, `InputType`, `Point`, `TouchEventLike`, `TouchPoint`

Here `GestureOptions` aliases `CoreGestureOptions`. The session returned by `createGesture()` has type `GestureInstance`. Use the root `one-touch` entry for built-in gesture callbacks.

## Example

```ts
import { createGesture } from '@one-touch/core'

const session = createGesture({ onInput: frame => console.log(frame.center) })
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

Use `import type { GestureOptions } from 'one-touch/core'` for a session without recognizers. The same name at the root includes gesture callbacks.

[Release checks and compatibility](https://one-touch.ntnyq.dev/develop/release)

## Pen data

Read `TouchPoint.pressure` and optional `TouchPoint.pen` in `onInput`. Pen `tiltX`, `tiltY` and `twist` use degrees. Barrel pressure (`tangentialPressure`) ranges from −1 to 1. The DOM adapter fills missing pen axes with zero. Mapping, recording and replay preserve these fields.

A synthetic start with `GestureInput.isHandoff === true` continues an existing drag. The flag is available on the starting `GestureFrame`. Omit it for physical presses. Recording and replay preserve the flag.
