# @one-touch/dom

Use `useGesture` in [Vue](vue.md) or [React](react.md) for automatic cleanup on unmount. Bind an element ref in the browser or use `handlers` in mini programs.

Pass a [gesture manager](../guide/composition.md) to `bindGesture` to share one binding across recognizers. Unbinding drops pending events from exclusive groups and keeps subscriptions for rebinding.

Install the public package with `pnpm add one-touch`.

Call `bindGesture(target, gesture, options?)` after mounting the element. It returns an idempotent cleanup function. Elements with pointer support use Pointer Events exclusively. Other elements use Touch Events. The module is safe to import during SSR.

If registration fails, the binding removes listeners and restores its scrolling policy. Unbinding disables callbacks immediately and attempts all removals, pointer releases, style restoration and session reset before rethrowing the first error. Use `finally` to destroy a manually owned session.

Invalid pointer coordinates, pressure or pen axes cause starts and moves to be ignored and releases to cancel the session. Wheel and hover listeners discard malformed samples. For missing or nonfinite deltas, `consumeScroll` returns `{ x: 0, y: 0 }` without reading layout or writing scroll offsets.

## Exports

Import these names from `@one-touch/dom` or `one-touch/dom`.

- **Functions** `bindGesture`, `bindWheel`, `bindTrackpad`, `bindHover`, `consumeScroll`
- **Types** `BindGestureOptions`, `GestureTarget`, `HoverSample`, `TrackpadSample`, `WheelSample`, `WheelOptions`

`GestureTarget` describes the element interface. Set `BindGestureOptions.touchAction` to control browser scrolling.

## Example

```ts
import { createGesture } from 'one-touch'
import { bindGesture } from 'one-touch/dom'

export function mount(surface: HTMLElement) {
  const gesture = createGesture({
    onTransform: event => console.log(event.matrix),
  })
  const unbind = bindGesture(surface, gesture, { touchAction: 'none' })
  return () => {
    try {
      unbind()
    } finally {
      gesture.destroy()
    }
  }
}
```

## Scrolling and cleanup

- Omit `touchAction` to keep the existing CSS. Use `pan-y` for horizontal dragging with vertical page scrolling. Reserve `none` for surfaces that own panning and zooming. The binding never calls `preventDefault()`.
- The element attempts capture on down. Hover and secondary mouse buttons are ignored. Lifting removes only that pointer. Cancellation or unexpected loss of capture ends the whole session. Capture loss after release is ignored.
- Unbinding removes listeners, releases capture, restores the previous inline policy and calls `reset()` to clear timers and session state. Rebind the instance or call `destroy()` on permanent unmount.

Run `pnpm run example:h5` from the repository root and open the Vite URL ending in `/examples/h5/`. On devices, check scrolling inside and outside the surface, pinch, release outside the boundary and unmount during a hold.

Record through the bound session’s `onInput` to compare pointer and touch snapshots. Stop before detaching the element. See [Recording, playback and debugging](devtools.md).

## Wheel and hover

`bindWheel(target, listener, options?)` preserves native deltas and `deltaMode` on `WheelSample` (0 pixels, 1 lines, 2 pages). Default scrolling continues. `bindHover(target, listener)` reports entry and exit with a `HoverSample`, ignores touch pointers and falls back to mouse events without Pointer Events. These listeners run outside touch sessions. Remove both on unmount.

```ts
import { bindHover, bindWheel } from 'one-touch/dom'

export function mountDesktop(surface: HTMLElement) {
  const offWheel = bindWheel(surface, e => console.log(e.deltaMode, e.deltaY))
  const offHover = bindHover(surface, (isInside, e) =>
    console.log(isInside, e.clientX),
  )
  return () => {
    offWheel()
    offHover()
  }
}
```

## Stationary pointers

Pass `mapPoint` to the gesture factory before calling `bindGesture`. Pointer Events keep viewport samples for stationary fingers, so moving a second finger never applies the transform twice. Measure the surface before the first contact and keep its geometry fixed until release.

[Platform compatibility](../develop/compatibility.md)

## Integration and upgrades

For server rendering, import the module at file scope and call `bindGesture` only after mounting. Detach before replacing the element so its original scrolling policy is restored.

[Release checks and compatibility](../develop/release.md)

## Pen and trackpad input

Read `TouchPoint.pressure` and optional `TouchPoint.pen` in `onInput`. Pen `tiltX`, `tiltY` and `twist` use degrees. Barrel pressure (`tangentialPressure`) ranges from −1 to 1. The DOM adapter fills missing pen axes with zero. Mapping, recording and replay preserve these fields.

Import `bindTrackpad(target, listener, options?)` from `one-touch/dom`. The listener receives a `TrackpadSample` and the original `WheelSample`. Scrolling produces `deltaX` and `deltaY` in CSS pixels (16 per line, 800 per page) with `scale` equal to 1. Ctrl+wheel from a pinch or mouse wheel yields zero translation. Multiply zoom by `scale` around `clientX` and `clientY`. Call the returned cleanup on unmount.

Import `consumeScroll` from `one-touch/dom` or `@one-touch/dom`. Use `accepts: (_, delta) => consumeScroll(element, delta, 'y')` on a scroll candidate. It updates the scroll offset synchronously and returns consumed finger movement in CSS pixels. Omit the axis to follow the dominant direction or pass `'x'` or `'y'` to yield perpendicular drags. It suppresses cross-axis jitter while scrolling and passes excess movement to the next candidate at an edge. Use nonnegative scroll offsets, disable smooth scrolling and set `touchAction: 'none'` for manual coordination. Apply the scroll only once. For browser-controlled vertical scrolling, set `pan-y` before contact and reserve vertical movement in the router’s `native` callback.

`consumeScroll` chooses x on a tie. It accumulates fractional CSS pixels per element and axis, returning excess only at the geometric edge. Pass the original router delta to each scroller. Each press starts fresh, even for a late parent. Stationary moves retain fractions. External scrolling replaces the cached position. Outside the router, send a zero vector once at the start of each press.

## Shared elements and capture

Calling `bindGesture` twice for the same element and session throws before listeners or styles change. Unbind before rebinding. Different sessions may share an element.

For horizontal rows, set `pan-y pinch-zoom` before contact and check ancestor policies. The latest explicit binding wins. Removing it restores the previous active policy, then the original inline style after the last removal. Omitted options have no effect. Cleanup preserves external style changes. Invalid pointer releases cancel the active gesture. After dispatch, even on errors, only contacts still active in the session retain capture.

When a bare session rejects a release or cancellation during coordinate mapping, `bindGesture` resets the stale contacts and rethrows the original error. If `onInput` throws after a partial release was accepted, the remaining contacts stay active.

## Wheel and mouse input

Both `bindWheel` and `bindTrackpad` accept a third argument of type `WheelOptions`. Listeners are passive by default. If an existing handler calls `preventDefault`, pass `{ passive: false }` and call `event.preventDefault?.()` only when `event.cancelable === true`.

A mouse drag is canceled on element or window blur, a context menu, or a move whose `buttons` mask reports the primary button released. Capture is released. Missing button data and pen or touch moves do not trigger this check.
