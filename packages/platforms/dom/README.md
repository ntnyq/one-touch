<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/dom</h1>

<p align="center">Bind gestures to DOM elements and control native scrolling.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/dom"><img src="https://img.shields.io/npm/v/@one-touch/dom.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/dom"><img src="https://img.shields.io/npm/dy/@one-touch/dom.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/dom">API Reference</a>
</p>

## Installation

```sh
pnpm add @one-touch/dom @one-touch/recognizers
```

## Usage

Set `touchAction: 'compute'` to derive scrolling and zoom from enabled recognizers. Use `only: ['pan']` and `pan: { axis: 'x' }` to keep vertical scrolling and viewport pinch zoom. Omit `touchAction` to preserve existing CSS. Explicit CSS values take precedence.

Call `mount(element)` to display horizontal drag distance. The browser handles vertical scrolling. Call the returned function on unmount.

```ts
import { bindGesture } from '@one-touch/dom'
import { createBasicGesture } from '@one-touch/recognizers'

export function mount(surface: HTMLElement) {
  const gesture = createBasicGesture({
    pan: { axis: 'x' },
    onPan: ({ movement }) => {
      surface.textContent = `Δx = ${movement.x}px`
    },
  })
  const unbind = bindGesture(surface, gesture, { touchAction: 'pan-y' })
  return () => {
    try {
      unbind()
    } finally {
      gesture.destroy()
    }
  }
}
```

## API

| Function                    | Purpose                                                |
| --------------------------- | ------------------------------------------------------ |
| `bindGesture`               | Forward pointer or touch input                         |
| `bindWheel`, `bindTrackpad` | Handle wheel input or normalized scrolling and zooming |
| `bindKeyboard`              | Keyboard controls                                      |
| `bindHover`                 | Track pointer hover                                    |
| `consumeScroll`             | Apply the scrollable part of a drag                    |

Calling `bindGesture` twice for the same element and session throws before listeners or styles change. Unbind before rebinding. Different sessions may share an element.

## Browser input policy

`pointerTypes` filters devices on press, e.g. `['touch', 'pen']`. Omit for all devices or pass an empty array to disable contact input. Touch Events count as `touch`. `preventClick: true` requires a manager with `pan` and intercepts the next pointer click in capture after `panEnd`. A new press clears the guard. Keyboard clicks remain available. `preventContextMenu: true` prevents the default menu on the surface. Both flags default to false. Pass `signal` to detach with `AbortController.abort()`. An already aborted signal skips installation.

## Input filtering and boundary cancellation

Set `pointerCancel: 'contact'` on `createGesture` or `createSession` to keep the other active contacts after `pointercancel`, `lostpointercapture` or `touchcancel`. Window blur and `cancelOnLeave` still cancel the entire session.

`buttons` accepts a mouse button mask from 0 to 31. Primary is 1 (default), secondary 2, middle 4, back 8 and forward 16. Use 3 for either primary or secondary, or 0 to exclude mice. Use `preventContextMenu: true` for secondary-button drags to keep the browser menu from interrupting them. A move with no allowed button held cancels the session.

The binding applies `pointerCancel` when a pen moves with `buttons: 0` after reporting a pressed button, or emits `pointerout` with `buttons: 0` and no `relatedTarget`. Crossing between elements or consistently reporting zero buttons on moves does not trigger this check. Without a hosting window, the binding listens for `pointerout` on the target itself.

Pressing a descendant preserves its native click and pointer capture. The binding tracks active pointers in the window capture phase even when a child stops propagation. Before an uncaptured pointer enters an iframe, the binding requests capture and cancels the session if capture fails. The binding cancels active mouse, pen and touch sessions on window blur, on `pagehide` or when `visibilitychange` reports a hidden document. It remains bound when the page returns.

Bindings on the same element share capture for each pointer until the last binding stops tracking it. Cleanup restores the original inline `touch-action` including `!important` and preserves external changes to the priority.

`ignore` accepts a CSS selector such as `'button, input'` or a predicate receiving the native event. Selectors follow the event path up to, but excluding, the bound element, including visible descendants in open shadow roots. It skips presses on matching descendants and their children or when the predicate returns `true`. The check runs once per press. Later moves, releases and cancellations from ignored contacts are skipped. `cancelOnLeave` defaults to false. Enable it to cancel the entire session, including pending holds, when a tracked contact moves or lifts outside the target's `getBoundingClientRect()`. Edges are inclusive. The check uses client coordinates before mapping.

## Edge scrolling

Pass the scroll surface to `createAutoScroll({ container })`. Call `update({ x, y })` with client coordinates during a drag.

`createAutoScroll` uses both axes by default. Limit it with `axis: 'x'` or `'y'`. The default `threshold` is 60 CSS pixels, capped at half the visible extent. The default `maxSpeed` is 800 CSS pixels per second. Zero disables scrolling. The curve exponent `acceleration` defaults to 2. Holding the pointer still near an edge continues scrolling.

Use synchronous scrolling with nonnegative offsets. List `parents` nearest first to pass unconsumed motion outward per axis. The `onScroll({ x, y })` callback receives the total actual displacement across the chain. Call the sort preset or drop controller’s `refresh()` there. Call `stop()` on release or cancellation and `destroy()` on teardown.

## Keyboard controls

Import `bindKeyboard(target, handle)` from `one-touch/dom` to give a focusable control a keyboard alternative to dragging. The handler receives `key` and `repeat`. Return `true` to prevent the default action. Call the returned cleanup on unmount.

Tab, modified shortcuts, composition, editing, descendant events and previously consumed keys pass through. Supply a name, instructions and a visible focus indicator. Use native buttons for activation and announce results with `role="status"`.

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
