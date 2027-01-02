# @one-touch/dom

Use `useGesture` in [Vue](vue.md) or [React](react.md) for automatic cleanup on unmount. Bind an element ref in the browser or use `handlers` in mini programs.

Pass a [gesture manager](../guide/composition.md) to `bindGesture` to share one binding across recognizers. Unbinding drops pending events from exclusive groups and keeps subscriptions for rebinding.

Install the public package with `pnpm add one-touch`.

Call `bindGesture(target, gesture, options?)` after mounting the element. It returns an idempotent cleanup function. Elements with pointer support use Pointer Events exclusively. Other elements use Touch Events. The module is safe to import during SSR.

If registration fails, the binding removes listeners and restores its scrolling policy. Unbinding disables callbacks immediately and attempts all removals, pointer releases, style restoration and session reset before rethrowing the first error. Use `finally` to destroy a manually owned session.

Invalid pointer coordinates, pressure or pen axes cause starts and moves to be ignored and releases to cancel the session. Wheel and hover listeners discard malformed samples. For missing or nonfinite deltas, `consumeScroll` returns `{ x: 0, y: 0 }` without reading layout or writing scroll offsets.

## Exports

Import these names from `@one-touch/dom` or `one-touch/dom`.

- **Functions** [`bindGesture`](../api/dom.md#bind-gesture), [`bindWheel`](../api/dom.md#bind-wheel), [`bindTrackpad`](../api/dom.md#bind-trackpad), [`bindHover`](../api/dom.md#bind-hover), [`bindKeyboard`](../api/dom.md#bind-keyboard), [`consumeScroll`](../api/dom.md#consume-scroll), [`createAutoScroll`](../api/dom.md#create-auto-scroll)
- **Types** [`BindGestureOptions`](../api/dom-types.md#bind-gesture-options), [`GestureTarget`](../api/dom-types.md#gesture-target), [`HoverSample`](../api/dom-types.md#hover-sample), [`TrackpadSample`](../api/dom-types.md#trackpad-sample), [`WheelSample`](../api/dom-types.md#wheel-sample), [`WheelOptions`](../api/dom-types.md#wheel-options), [`AutoScrollOptions`](../api/dom-types.md#auto-scroll-options)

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
- The element attempts capture on a direct press. Hover and secondary mouse buttons are ignored. Lifting removes only that pointer. By default, cancellation or unexpected loss of capture ends the whole session. Capture loss after release is ignored.
- Unbinding removes listeners, releases capture, restores the previous inline policy and calls `reset()` to clear timers and session state. Rebind the instance or call `destroy()` on permanent unmount.

Run `pnpm run example:h5` from the repository root and open the Vite URL ending in `/examples/h5/`. On devices, check scrolling inside and outside the surface, pinch, release outside the boundary and unmount during a hold.

Record through the bound session’s `onInput` to compare pointer and touch snapshots. Stop before detaching the element. See [Recording, playback and debugging](devtools.md).

## Computing browser policies {#compute}

Set `touchAction: 'compute'` to derive scrolling and zoom from enabled recognizers. Use `only: ['pan']` and `pan: { axis: 'x' }` to keep vertical scrolling and viewport pinch zoom. Omit `touchAction` to preserve existing CSS. Explicit CSS values take precedence.

```ts
import { createGesture } from 'one-touch'
import { bindGesture } from 'one-touch/dom'

export function mount(surface: HTMLElement) {
  const gesture = createGesture({ only: ['pan'], pan: { axis: 'x' } })
  const unbind = bindGesture(surface, gesture, { touchAction: 'compute' })
  return () => {
    try {
      unbind()
    } finally {
      gesture.destroy()
    }
  }
}
```

| Enabled recognizers                                                 | Inline CSS         |
| ------------------------------------------------------------------- | ------------------ |
| No reservations, e.g. long press or contact observation only        | `auto`             |
| Only `tap`, reserving double taps                                   | `manipulation`     |
| Horizontal single-contact pan or left/right swipe                   | `pan-y pinch-zoom` |
| Vertical single-contact pan or up/down swipe                        | `pan-x pinch-zoom` |
| Free single-contact pan or recognizers on both axes                 | `pinch-zoom`       |
| Pinch, rotate, two-finger pan, transform or the full default preset | `none`             |

`pan.maxPointers > 1` also reserves pinch zoom. A single-contact transform (`minPointers: 1`, `maxPointers: 1`) keeps viewport pinch zoom. With `swipe.axis: 'auto'`, the direction selects the axis. The browser decides at contact start. Ancestor CSS can further restrict actions. The manager combines [blockNative](../api/plugin-context.md#plugin-hooks) flags before contact, skipping disabled plugins. First-frame `enabled` and `apply` predicates run at input time, so their plugins count as potential participants. Callback presence has no effect.

`enable`, `disable`, `updateOptions` and framework configuration changes refresh the policy for the next contact. A paused manager computes `auto`. Computed bindings on the same element combine restrictions. The newest active explicit binding takes precedence. Detach or abort restores remaining policies or the original inline value and priority, preserving external edits.

Use explicit `pan-y` for a carousel that must suppress viewport zoom. Swipe rows usually benefit from retaining zoom. Limit zoom restrictions to the interactive surface. Core sessions and nested routers lack the plugin observer and throw a `TypeError` with `compute`. Use an explicit CSS value or omit the option.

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

A mouse drag is canceled on element blur, a context menu, or a move whose `buttons` mask reports the primary button released. Capture is released. The binding ignores missing button data and skips button checks for touch input.

The binding applies `pointerCancel` when a pen moves with `buttons: 0` after reporting a pressed button, or emits `pointerout` with `buttons: 0` and no `relatedTarget`. Crossing between elements or consistently reporting zero buttons on moves does not trigger this check. Without a hosting window, the binding listens for `pointerout` on the target itself.

## Browser input policy

Set `pointerCancel: 'contact'` on `createGesture` or `createSession` to keep the other active contacts after `pointercancel`, `lostpointercapture` or `touchcancel`. Window blur and `cancelOnLeave` still cancel the entire session.

`pointerTypes` filters devices on press, e.g. `['touch', 'pen']`. Omit for all devices or pass an empty array to disable contact input. Touch Events count as `touch`. `preventClick: true` requires a manager with `pan` and intercepts the next pointer click in capture after `panEnd`. A new press clears the guard. Keyboard clicks remain available. `preventContextMenu: true` prevents the default menu on the surface. Both flags default to false. Pass `signal` to detach with `AbortController.abort()`. An already aborted signal skips installation.

## Input filtering and boundary cancellation

`buttons` accepts a mouse button mask from 0 to 31. Primary is 1 (default), secondary 2, middle 4, back 8 and forward 16. Use 3 for either primary or secondary, or 0 to exclude mice. Use `preventContextMenu: true` for secondary-button drags to keep the browser menu from interrupting them. A move with no allowed button held cancels the session.

Pressing a descendant preserves its native click and pointer capture. The binding tracks active pointers in the window capture phase even when a child stops propagation. Before an uncaptured pointer enters an iframe, the binding requests capture and cancels the session if capture fails. The binding cancels active mouse, pen and touch sessions on window blur, on `pagehide` or when `visibilitychange` reports a hidden document. It remains bound when the page returns.

Bindings on the same element share capture for each pointer until the last binding stops tracking it. Cleanup restores the original inline `touch-action` including `!important` and preserves external changes to the priority.

`ignore` accepts a CSS selector such as `'button, input'` or a predicate receiving the native event. Selectors follow the event path up to, but excluding, the bound element, including visible descendants in open shadow roots. It skips presses on matching descendants and their children or when the predicate returns `true`. The check runs once per press. Later moves, releases and cancellations from ignored contacts are skipped. `cancelOnLeave` defaults to false. Enable it to cancel the entire session, including pending holds, when a tracked contact moves or lifts outside the target's `getBoundingClientRect()`. Edges are inclusive. The check uses client coordinates before mapping.

Pass the scroll container to `createAutoScroll({ container })`. Call `update({ x, y })` with viewport coordinates during a drag, `stop()` on release or cancellation, and `destroy()` on unmount.

`createAutoScroll` uses both axes by default. Limit it with `axis: 'x'` or `'y'`. The default `threshold` is 60 CSS pixels, capped at half the visible extent. The default `maxSpeed` is 800 CSS pixels per second. Zero disables scrolling. The curve exponent `acceleration` defaults to 2. Holding the pointer still near an edge continues scrolling.

Use synchronous scrolling with nonnegative offsets. List `parents` nearest first to pass unconsumed motion outward per axis. The `onScroll({ x, y })` callback receives the total actual displacement across the chain. Call the sort preset or drop controller’s `refresh()` there. Call `stop()` on release or cancellation and `destroy()` on teardown.

## Keyboard controls

For keyboard dragging, sorting, resizing, focus navigation and announcements see [one-touch/accessibility](./accessibility.md).

Import `bindKeyboard(target, handle)` from `one-touch/dom` to give a focusable control a keyboard alternative to dragging. The handler receives `key` and `repeat`. Return `true` to prevent the default action. Call the returned cleanup on unmount.

Tab, modified shortcuts, composition, editing, descendant events and previously consumed keys pass through. Supply a name, instructions and a visible focus indicator. Use native buttons for activation and announce results with `role="status"`.
