# Quick start

Try image preview, carousel, bottom drawer and swipe to delete in the [Playground](playground.md) with touch, mouse or buttons. [Compare motion models](playground.md?scene=motion) with a single flick, [replay pen strokes](playground.md?scene=ink), [move photos between columns](playground.md?scene=board) or [crop an image](playground.md?scene=crop).

Resize [split panes](playground.md?scene=split), adjust [rotary controls](playground.md?scene=dial), compare [path processing algorithms](playground.md?scene=processing), or explore bounce, decay and tracking in the [physics sandbox](playground.md?scene=sandbox).

Explore [Pan intent and velocity](playground.md?scene=intent), [Coordinate mapping](playground.md?scene=coordinates), [Gesture configuration comparison](playground.md?scene=comparison), and [Plugin dependencies and lifecycle](playground.md?scene=lifecycle).

Try [Stylus and pressure](playground.md?scene=stylus), [Infinite canvas](playground.md?scene=infinite), [Spatial queries and snapping](playground.md?scene=spatial), and [Accessible grid editor](playground.md?scene=grid).

Explore [One-handed zoom](playground.md?scene=zoom), [Multi-finger shortcuts](playground.md?scene=shortcuts), [Continuous transforms](playground.md?scene=continuity), and [Browser input policies](playground.md?scene=browser).

Swipe back with [edge navigation](playground.md?scene=edge), step through a [gesture test](playground.md?scene=bench), edit a postcard with [free transform](playground.md?scene=transform) or compare [dropzone hit tests](playground.md?scene=dropzone).

Fly with the [virtual joystick](playground.md?scene=joystick), [reorder a long queue](playground.md?scene=sort), try [inertia handoff](playground.md?scene=nested) or navigate the [map](playground.md?scene=map) with a mouse or trackpad.

Scroll the [station wheel](playground.md?scene=wheel), filter a [time range](playground.md?scene=range), compare [input adapters](playground.md?scene=adapters) or drive [SVG and Canvas](playground.md?scene=renderers) with one gesture.

Try three fingers in the [gesture lab](playground.md?scene=advanced), scrub an [animation timeline](playground.md?scene=timeline), compare [path constraints](playground.md?scene=constraints) and measure recognition time in the [profiler](playground.md?scene=profiler).

Try [nested gestures](playground.md?scene=nested) across a list and sheet, align layers in the [poster editor](playground.md?scene=poster), or inspect dependencies and adjust thresholds in the [plugin demo](playground.md?scene=plugin).

Compare the events from one flick under [four composition rules](playground.md?scene=rules) or draw a [custom gesture template](playground.md?scene=path). Try a lasso on the [star chart](playground.md?scene=stars) or pan, zoom and rotate the [map](playground.md?scene=map).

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

## Select built-in recognizers {#only}

Default dispatch order is `tap`, `longPress`, `pan`, `swipe`, `pinch`, `rotate`, `twoFingerPan`, `transform`, `multiTouch`. Pass `only` to select a subset or `[]` to skip all built-ins. Additional `plugins` always follow in declaration order. Duplicate or unknown names, non-array values and settings for excluded recognizers throw. The `tap` recognizer emits `singleTap` and `doubleTap`. Select `tap` and use the top-level `doubleTap` option to configure pair matching.

```ts
import { createGesture } from 'one-touch'

const gesture = createGesture({
  only: ['pan', 'tap'],
  pan: { threshold: 6 },
  doubleTap: { interval: 250 },
  onDoubleTap: frame => console.log(frame.center),
  onPan: frame => console.log(frame.movement),
})
gesture.destroy()
```

React and Vue also accept `only` in `useGesture`. An equivalent set of names preserves active contacts and timers. Adding or removing a name rebuilds the manager. Use an inline array or `as const` for precise event and option types. The selection reduces setup and dispatch work at runtime. To tree-shake unused recognizers, use explicit imports with `createManager` as shown below.

## Taps and interruptions {#cancellation}

`onTap` fires on each qualifying release, including both taps of a double tap. Use `onSingleTap` and `onDoubleTap` for mutually exclusive actions. The default wait for a second tap is 300 ms.

By default, a pan does not resume after multi-touch and a system cancellation ends the whole session. For an image preview, enable `pan.resumeAfterMultiTouch` to continue dragging after a normal lift. Also set `pointerCancel: 'contact'` to continue after the system cancels one contact.

```ts
import { createGesture } from 'one-touch'
import { bindGesture } from 'one-touch/dom'

export function mountPreview(surface: HTMLElement) {
  const gesture = createGesture({
    pointerCancel: 'contact',
    pan: { resumeAfterMultiTouch: true },
    onSingleTap: () => surface.classList.toggle('show-controls'),
    onDoubleTap: () => surface.classList.toggle('zoomed'),
    onPan: ({ delta }) => surface.scrollBy(-delta.x, -delta.y),
  })
  const unbind = bindGesture(surface, gesture, {
    touchAction: 'none',
    preventClick: true,
  })
  return () => {
    gesture.cancel()
    unbind()
    gesture.destroy()
  }
}
```

The surviving finger starts a new pan after moving past the threshold from its current position. Window blur still cancels the entire session. The optional `preventClick` guard suppresses the next pointer click after `panEnd` and preserves keyboard activation. Unbinding and destruction clear state silently. Call `cancel()` first if the UI relies on `onPanCancel` to roll back a preview.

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
