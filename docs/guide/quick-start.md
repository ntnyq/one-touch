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

## Select recognizers for a swipe row

The default `createGesture` installs the preset. Use `createManager` with explicit factories to reduce the bundle. Runtime `disable()` keeps the code. With a 9 px move before release, the default 8 px Pan suppresses Tap even if only Tap has a listener. Tap alone accepts up to 10 px. With the same displacement reported only at release, both configurations emit Tap.

The row reveals an 88 px action when dragged past halfway. Commit only on release, roll back on cancel and require an explicit button press to delete.

```ts
import { bindGesture } from 'one-touch/dom'
import { createManager } from 'one-touch/manager'
import { createTouchHandlers } from 'one-touch/miniprogram'
import { createPan } from 'one-touch/recognizers'

export function createRow(render: (x: number) => void) {
  let saved = 0
  const offset = (x: number) => Math.max(-88, Math.min(0, saved + x))
  return createManager({
    plugins: [createPan({ axis: 'x', shouldLockAxis: true })],
    onPan: ({ movement }) => render(offset(movement.x)),
    onPanEnd({ movement }) {
      saved = offset(movement.x) < -44 ? -88 : 0
      render(saved)
    },
    onPanCancel: () => render(saved),
  })
}

export function mountRow(surface: HTMLElement) {
  const row = createRow(x => {
    surface.style.transform = `translateX(${x}px)`
  })
  const unbind = bindGesture(surface, row, { touchAction: 'pan-y pinch-zoom' })
  return () => {
    unbind()
    row.destroy()
  }
}

export function setupWeChatRow(render: (x: number) => void) {
  const row = createRow(render)
  return {
    handlers: createTouchHandlers(row),
    hide: row.cancel,
    unload: row.destroy,
  }
}
```

Use one instance per row. On WeChat, render with `setData`, forward start, move, end and cancel to the matching handlers, and call `hide` and `unload` on page lifecycle changes. Choose `bindtouchmove` for propagation or `catchtouchmove` to intercept, then test the scroll container on the host.

Keep CSS defaults on buttons. For a vertical drawer inside a horizontal scroller try `pan-x pinch-zoom`. Reserve `none` for custom zoom areas and provide zoom buttons. For frame-only input use `import { createSession } from 'one-touch/core'`.

React and Vue expose `usePluginGesture` alongside `useGesture`. Pass a stable `plugins` tuple to install exactly those recognizers. `PluginGestureOptions` infers callbacks and rule names from the tuple. Tap alone accepts a 9 px move by default. Adding Pan can suppress the same tap.

## Agent skill {#agent-skill}

Run this command from the root of the one-touch source repository to install the `one-touch` skill.

```sh
pnpm dlx skills add ./skills/one-touch
```

Add `-g` to make the skill available across projects. In Codex, try “`$one-touch` Choose a binding for this project, add horizontal dragging to this React component, preserve vertical page scrolling, and clean up on unmount.”
