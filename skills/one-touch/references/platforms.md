# Input sources

The session freezes each accepted frame, its center, both contact lists, each contact and its pen data. Copy values before editing them. The original input and `rawEvent` stay under the caller’s control.

`mapPoint` runs once per entry in each list. The same ID can have different coordinates in the two lists. Manual cancellation reuses the mapped coordinates.

Unbind before calling `bindGesture` or `bindMiniGame` again with the same target and session. Duplicate pairs throw. Multiple sessions can share a target.

## Browser

[Mount a horizontal drag](../examples/dom.ts) with `const dispose = mountDrag(element, x => { element.style.translate = x + 'px' })`. Start at zero and call `dispose()` when removing the element. The example rolls back interrupted moves.

`bindGesture` from `one-touch/dom` selects pointer or touch events. Set `touchAction` before the first contact. Choose `pan-y` for a horizontal control in a scrolling page, `pan-x` for the opposite case, or `none` on an app-controlled zoom surface. Bind a drawer's vertical pan to its handle only so content can scroll.

Read pressure and optional `point.pen` axes in `onInput`. `bindTrackpad` handles pixel scrolling and Ctrl+wheel zoom at client coordinates. Mouse Ctrl+wheel can also trigger it. Dispose this listener separately and avoid processing the same wheel event twice.

## Component events

Instantiate [createSurface](../examples/miniprogram.ts) once per page or component, e.g. `this.surface = createSurface(action => this.setData({ action }))` in WeChat `onLoad`. Bundle npm subpaths for the host. Use page methods that forward the original event to the corresponding surface method.

```html
<view
  bindtouchstart="start"
  bindtouchmove="move"
  bindtouchend="end"
  bindtouchcancel="cancel"
  >Hold or tap</view
>
```

| Page method     | Forward to                          |
| --------------- | ----------------------------------- |
| `start(event)`  | `this.surface.onTouchStart(event)`  |
| `move(event)`   | `this.surface.onTouchMove(event)`   |
| `end(event)`    | `this.surface.onTouchEnd(event)`    |
| `cancel(event)` | `this.surface.onTouchCancel(event)` |
| `onHide()`      | `this.surface.onHide()`             |
| `onUnload()`    | `this.surface.onUnload()`           |

Use `catchtouchmove` where WeChat bubbling should stop. Check both contact lists and host propagation on Kuaishou, Baidu and other mini programs. For framework-managed instances use [React](react.md) or [Vue](vue.md) handlers directly.

For WeChat render-layer motion install `@one-touch/miniprogram` directly and copy its `transform.wxs` beside the page. Include `<wxs module="motion" src="./transform.wxs" />`. Bind all four phases to `motion.transform` on a node with an id and initial `data-x`, `data-y`, `data-scale`, `data-rotation`. Save `id, x, y, scale, rotation, cancelled` in `commitTransform` on release. Cancellation or a third finger restores the starting transform. Remove the node on hide and remount with committed values.

## Mini games

Pass the global target with paired `onTouch*` and `offTouch*` methods to [mountScene](../examples/minigame.ts). Register its `onHide` with the host and detach that lifecycle listener on teardown. Call `dispose()` when leaving the scene. Unbinding cancels active input.

## Custom input

Import `normalizeTouch` from `one-touch`. Feed `gesture.feed(normalizeTouch(type, event, gesture.getState()?.points ?? []))` for `start`, `move`, `end` and `cancel`. The third argument filters unrelated contacts. Keep monotonic millisecond `timeStamp`, stable `identifier`, `clientX`, `clientY` and optional `force`. On release put lifted contacts in `changedTouches` and only remaining contacts in `touches`. For already normalized input feed `{ type, timeStamp, points, changedPoints }` with `{ id, x, y }` points.

This complete tap takes 80 ms. The release has no active contacts, so the final center comes from the lifted point.

```ts
import { createGesture, normalizeTouch } from 'one-touch'

const gesture = createGesture({
  onTap: ({ center, duration }) => console.log(center.x, center.y, duration),
})
const point = { identifier: 1, clientX: 20, clientY: 40 }
try {
  gesture.feed(
    normalizeTouch('start', {
      timeStamp: 0,
      touches: [point],
      changedTouches: [point],
    }),
  )
  gesture.feed(
    normalizeTouch('end', {
      timeStamp: 80,
      touches: [],
      changedTouches: [point],
    }),
  )
  // Logs 20 40 80.
} finally {
  gesture.destroy()
}
```

## Host-specific behavior

`consumeScroll` chooses x on a tie. It accumulates fractional CSS pixels per element and axis, returning excess only at the geometric edge. Pass the original router delta to each scroller. Each press starts fresh, even for a late parent. Stationary moves retain fractions. External scrolling replaces the cached position. Outside the router, send a zero vector once at the start of each press.

Use a distinct `data-id` on each WXS node. Set numeric `data-origin-x` and `data-origin-y` to its untransformed center in client pixels to keep the pinch focus fixed. Optional `data-min-x`, `data-max-x`, `data-min-y`, `data-max-y` constrain translation. Set positive `data-min-scale` and `data-max-scale` for zoom. To replace the transform externally, update the style and dataset together and increment `data-revision`. The next event discards the previous session. Normal lifts include final `changedTouches` coordinates.

For uni-app x copy `native.uts` from the root of `@one-touch/miniprogram`. Import `NativeGesture` and `NativeOptions` locally. Pass `new NativeOptions()` as the optional second constructor argument. Defaults are `tapDuration` 250 ms, `holdDelay` 500 ms, `panThreshold` 8 px, `swipeDistance` 30 px, `swipeDuration` 500 ms and `swipeVelocity` 0.3 px/ms. Use finite nonnegative values. Call `feed(phase, event)` with both touch lists, `cancel()` on hide and `destroy()` on unload.

Keep one instance per uni-app x page. Place this page next to the copied file.

```vue
<template>
  <view style="padding: 20px">
    <text>Native UTS</text>
    <view
      style="height: 340px; background-color: #e2f7f3"
      @touchstart="forward('start', $event)"
      @touchmove="forward('move', $event)"
      @touchend="forward('end', $event)"
      @touchcancel="forward('cancel', $event)"
    >
      <text>{{ result }}</text>
    </view>
  </view>
</template>
<script lang="uts">
import { NativeGesture, Motion } from './native.uts'

export default {
  data() {
    return { result: 'Tap, hold, swipe, pinch or rotate', gesture: null as NativeGesture | null }
  },
  onLoad() {
    this.gesture = new NativeGesture((motion: Motion) => {
      this.result = JSON.stringify(motion) ?? ''
    })
  },
  methods: {
    forward(phase: string, event: TouchEvent) {
      this.gesture?.feed(phase, event)
    }
  },
  onHide() {
    this.gesture?.cancel()
  },
  onUnload() {
    this.gesture?.destroy()
    this.gesture = null
  }
}
</script>
```

Updates emit `pan`, `longPress` or `transform`. On the last lift the first matching result wins in this order: `transformEnd` after two contacts, `longPressEnd` after a hold, `tap` within the tap limits, `swipe` when all swipe limits pass, then `panEnd` for a drag or `end` otherwise. Cancellation or a third contact emits `cancel` during active input.

For horizontal rows, set `pan-y pinch-zoom` before contact and check ancestor policies. The latest explicit binding wins. Removing it restores the previous active policy, then the original inline style after the last removal. Omitted options have no effect. Cleanup preserves external style changes. When a bare session rejects a release or cancellation during coordinate mapping, `bindGesture` resets the stale contacts and rethrows the original error. If `onInput` throws after a partial release was accepted, the remaining contacts stay active. Invalid pointer releases cancel the active gesture. After dispatch, even on errors, only contacts still active in the session retain capture.

`normalizeTouch` checks timestamps, coordinates, IDs and supplied pressure for finite numbers. Each list must contain distinct IDs and have a nonnegative safe integer length with no missing contacts. Missing events or lists also fail validation. For invalid `start` and `move`, the session ignores the empty input and keeps the previous frame. Invalid `end` and `cancel` produce an empty cancellation using the last center. The manager clears pending recognition. The input retains the host event in `rawEvent`. Plugin and callback errors still clear the manager session and propagate to the caller.

## Wheel and mouse input

Both `bindWheel` and `bindTrackpad` accept a third argument of type `WheelOptions`. Listeners are passive by default. If an existing handler calls `preventDefault`, pass `{ passive: false }` and call `event.preventDefault?.()` only when `event.cancelable === true`.

A mouse drag is canceled on element or window blur, a context menu, or a move whose `buttons` mask reports the primary button released. Capture is released. Missing button data and pen or touch moves do not trigger this check.
