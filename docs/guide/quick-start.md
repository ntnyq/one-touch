# Quick start

Try image preview, carousel, bottom drawer and swipe to delete in the [Playground](playground.md) with touch, mouse or buttons.

Use `useGesture` in [Vue](../packages/vue.md) or [React](../packages/react.md) for automatic cleanup on unmount. Bind an element ref in the browser or use `handlers` in mini programs.

Bind an H5 element with [bindGesture](../packages/dom.md). For WeChat, Taro React, Taro Vue and uni-app Vue 3, forward component events with [createTouchHandlers](../packages/miniprogram.md). Use one binding per surface.

```sh
pnpm add one-touch
```

Create one session per interaction area. This example logs the position (20, 40) and a duration of 80 ms on release.

```ts
import { createGesture, normalizeTouch } from 'one-touch'

const gesture = createGesture({
  onTap(frame) {
    console.log(frame.center, frame.duration)
  },
  onPan({ delta }) {
    console.log(delta.x, delta.y)
  },
})

const point = { identifier: 1, clientX: 20, clientY: 40 }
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
gesture.destroy()
```

Forward touchstart, touchmove, touchend and touchcancel to normalizeTouch using start, move, end and cancel. Use events from the same interaction area. Keep the instance between events. Call cancel() on interruption and destroy() when the component unmounts.

For single and double taps, keep the session alive through the decision window. See the [API reference](api.md) for timing and input requirements.

For image viewers and canvas editors, see the [continuous transform](../packages/one-touch.md) and [pair gesture](../packages/recognizers.md) examples.

See [composition and custom recognizers](composition.md) to distinguish dragging, swiping and holding.
