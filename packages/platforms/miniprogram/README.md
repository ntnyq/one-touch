<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/miniprogram</h1>

<p align="center">Handle touch events in mini programs and mini games.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/miniprogram"><img src="https://img.shields.io/npm/v/@one-touch/miniprogram.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/miniprogram"><img src="https://img.shields.io/npm/dy/@one-touch/miniprogram.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/miniprogram">API Reference</a>
</p>

## Installation

```sh
pnpm add @one-touch/miniprogram @one-touch/recognizers
```

## Usage

```ts
import { createTouchHandlers } from '@one-touch/miniprogram'
import { createBasicGesture } from '@one-touch/recognizers'

export function setupPage() {
  const gesture = createBasicGesture({
    onTap: frame => console.log(frame.center),
  })
  return {
    ...createTouchHandlers(gesture),
    onHide: gesture.cancel,
    onUnload: gesture.destroy,
  }
}
```

Bind `touchstart`, `touchmove`, `touchend` and `touchcancel` to `onTouchStart`, `onTouchMove`, `onTouchEnd` and `onTouchCancel` respectively. Forward the original events. For global mini game input, use `bindMiniGame` and call its cleanup function on exit.

A second `bindMiniGame` call for the same host and session throws before adding listeners. Unbind before rebinding. Different sessions can share a host.

For single-finger pan set `data-axis-threshold="{{8}}"` and `data-handoff="{{true}}"`. Implement `forwardHandoff({ id, handoff })` to consume the remaining displacement using `handoff.axis` and `handoff.delta`. When using `data-direction`, `data-max-angle`, `data-min-distance`, `data-min-velocity`, `data-activation-delay`, `data-min-pointers` or `data-max-pointers`, implement `reportDecision({ id, decision })` to receive activation, failure or cancellation.

For raw WXS nodes use `data-inertia="{{true}}"`, `data-snap-x="{{[0, 80, 160]}}"`, `data-snap-y` and `data-rebound="{{36}}"` for translation physics. Implement `releaseTransform({ id, view })` for the start of an animation and `settleTransform({ id, view })` for the final position. Releases without animation and cancellations still use `commitTransform`. The native WeChat components supply all three handlers.

Bind all four touch phases on a node to one of `motion.pan`, `motion.pinch`, `motion.rotate` or `motion.swipe` to isolate a gesture. Alternatively bind `motion.transform` with `data-gesture`. Increment `data-revision` and restore the committed style when switching gestures. Use `data-axis="auto"` to lock translation. Set `data-emit-move="{{true}}"` and `data-move-interval="{{50}}"` to call `previewTransform` at most once per 50 ms. Override the method with `data-move`. A qualifying swipe calls `commitSwipe({ id, swipe })` only. Override it with `data-swipe-commit`.

When binding `transform.wxs` directly, set `data-drag-only="{{true}}"` to cancel on a second finger. Use `data-axis="x"` or `data-axis="y"` to restrict translation, or `data-rotatable="{{false}}"` to disable rotation while preserving pinch zoom.

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
