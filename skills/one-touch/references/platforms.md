# Input sources

The session freezes each accepted frame, its center, both contact lists, each contact and its pen data. Copy values before editing them. The original input and `rawEvent` stay under the caller’s control.

`mapPoint` runs once per entry in each list. The same ID can have different coordinates in the two lists. Manual cancellation reuses the mapped coordinates.

Unbind before calling `bindGesture` or `bindMiniGame` again with the same target and session. Duplicate pairs throw. Multiple sessions can share a target.

## Browser

[Mount a horizontal drag](../examples/dom.ts) with ``const dispose = mountDrag(element, x => { element.style.translate = `${x}px` })``. Start at zero and call `dispose()` when removing the element. The example rolls back interrupted moves.

`bindGesture` from `one-touch/dom` selects pointer or touch events. Set `touchAction` before the first contact. Choose `pan-y` for a horizontal control in a scrolling page, `pan-x` for the opposite case, or `none` on an app-controlled zoom surface. Set `touchAction: 'compute'` to derive scrolling and zoom from enabled recognizers. Use `only: ['pan']` and `pan: { axis: 'x' }` to keep vertical scrolling and viewport pinch zoom. Omit `touchAction` to preserve existing CSS. Explicit CSS values take precedence. Use a manager for computation. The full preset reserves all movement and zoom. Bind a drawer's vertical pan to its handle only so content can scroll.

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

A mouse drag is canceled on element blur, a context menu, or a move whose `buttons` mask reports the primary button released. Capture is released. The binding ignores missing button data and skips button checks for touch input.

The binding applies `pointerCancel` when a pen moves with `buttons: 0` after reporting a pressed button, or emits `pointerout` with `buttons: 0` and no `relatedTarget`. Crossing between elements or consistently reporting zero buttons on moves does not trigger this check. Without a hosting window, the binding listens for `pointerout` on the target itself.

## Browser input policy

`pointerTypes` filters devices on press, e.g. `['touch', 'pen']`. Omit for all devices or pass an empty array to disable contact input. Touch Events count as `touch`. `preventClick: true` requires a manager with `pan` and intercepts the next pointer click in capture after `panEnd`. A new press clears the guard. Keyboard clicks remain available. `preventContextMenu: true` prevents the default menu on the surface. Both flags default to false. Pass `signal` to detach with `AbortController.abort()`. An already aborted signal skips installation.

## Douyin Mini Game and renderer examples

Run `pnpm run example:platforms` and import `examples/platforms/dist/douyin-game` as a game in Douyin DevTools. The entry uses global listeners including [tt.onTouchStart](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/api/javascript-api/foundation/system/click-event/tt-on-touch-start). Tap, hold or drag to see feedback on the canvas. Hiding removes touch listeners and showing reinstalls them. A simulated host checks pixel ratio mapping and repeated shows. DevTools and device tests are pending.

In `examples/vanilla/renderers.ts`, call `mountPixiDrag(app.view, app.screen, sprite, render)` for parent-local dragging with cancellation rollback. Call `mountThreeControls(renderer.domElement, mesh, camera, render)` for object rotation and pinch zoom. Keep rendering in the host and call the returned cleanup on unmount. The optional render callback redraws after movement and cancellation. The browser example in `examples/h5/renderers.html` uses PixiJS 6.5.10 and Three.js 0.188.0.

## Input filtering and boundary cancellation

`buttons` accepts a mouse button mask from 0 to 31. Primary is 1 (default), secondary 2, middle 4, back 8 and forward 16. Use 3 for either primary or secondary, or 0 to exclude mice. Use `preventContextMenu: true` for secondary-button drags to keep the browser menu from interrupting them. A move with no allowed button held cancels the session.

Pressing a descendant preserves its native click and pointer capture. The binding tracks active pointers in the window capture phase even when a child stops propagation. Before an uncaptured pointer enters an iframe, the binding requests capture and cancels the session if capture fails. The binding cancels active mouse, pen and touch sessions on window blur, on `pagehide` or when `visibilitychange` reports a hidden document. It remains bound when the page returns.

Framework bindings apply replacement `ignore` predicates on the next press without resetting active contacts. Unbinding one session keeps pointer capture for other sessions tracking the same pointer on that element.

Set `pointerCancel: 'contact'` on `createGesture` or `createSession` to keep the other active contacts after `pointercancel`, `lostpointercapture` or `touchcancel`. Window blur and `cancelOnLeave` still cancel the entire session. `pan.resumeAfterMultiTouch` defaults to `false`. Enable it to start a new drag segment when one finger remains after multi-touch interrupted the drag. Displacement, velocity, axis and activation delay restart at the surviving position. The next qualifying move emits `panStart` followed by `pan`. If `maxPointers` allows the original primary finger to keep dragging, its baseline stays unchanged.

`ignore` accepts a CSS selector such as `'button, input'` or a predicate receiving the native event. Selectors follow the event path up to, but excluding, the bound element, including visible descendants in open shadow roots. It skips presses on matching descendants and their children or when the predicate returns `true`. Later moves are not filtered. `cancelOnLeave` defaults to false. Enable it to cancel the entire session, including pending holds, when a tracked contact moves or lifts outside the target's `getBoundingClientRect()`. Edges are inclusive. The check uses client coordinates before mapping.

## React Native

For UI-thread regressions, run `pnpm run example:native` in the OneTouch repository. Compare Baseline and Block JS on the same release device. Inspect `blockedFps`, `blocked.moving` and the maximum frame gap. Use Race for pan versus long press and Interrupt for animated position takeover. For regression checks, export at least three valid rounds with Share JSON, then run `pnpm run bench:native reference.json current.json` for the same device, scenario, target, round count and warm-up. Exit 1 means regression and 2 means invalid or incomparable data. For multiple devices use `pnpm run bench:native:lab` with `record`, `pin`, `trend`, `chart` and `check`. Archive trusted repeats only. Five batches from the pinned build enable calibration. Keep candidates separate until review. Keep synthetic worklet results separate from device measurements.

For UI-thread motion, import `createReanimatedAdapter` from `one-touch/react-native-reanimated` or `@one-touch/react-native-reanimated`. Pass `{ Gesture, makeMutable, cancelAnimation, withSpring, withDecay, isWorkletFunction }` from Gesture Handler, Reanimated and Worklets. Compile the adapter and `@one-touch/physics` with `react-native-worklets/plugin`. Bind the memoized builder to a GestureDetector inside GestureHandlerRootView. Use separate shared values for pan axes, positive pinch bounds and radians for rotation. Keep `onStart`, `onUpdate` and `onFinalize` intact. Use `scheduleOnRN` from a successful `onEnd` for JavaScript notifications. See the [Expo example](https://github.com/ntnyq/one-touch/tree/main/examples/react-native).

Install `one-touch` in a React Native app with React 18 or 19 and import from `one-touch/react-native`. You can also install and import `@one-touch/react-native` directly.

### Exports

- **Functions** `createNativeTouchHandlers`, `useNativeGesture`
- **Types** `NativeTouchEvent`

### View binding

Call the hook below in your component and spread `handlers` on `<View {...handlers} />`. Handlers read `nativeEvent.timestamp`, `touches` and `changedTouches`, use root-relative `pageX` and `pageY`, and preserve the wrapper as `rawEvent`. Pass `mapPoint` for local coordinates.

```ts
import { useNativeGesture } from 'one-touch/react-native'
import { createLongPressZoom } from 'one-touch/recognizers'

const plugins = [createLongPressZoom()] as const

export function usePhoto() {
  return useNativeGesture({
    plugins,
    onLongPressZoom: event => console.log(event.scale, event.origin),
  })
}
```

Keep plugin references stable. Callback changes preserve the session. Configuration changes recreate it. Call `gesture.cancel()` when hiding a screen. The hook cleans up on unmount. The four touch props leave responder ownership and scrolling to the host.

For an existing session, call `createNativeTouchHandlers(gesture)` and destroy the session yourself. Bind one set of handlers per view.

## Native WeChat components

Register `@one-touch/wechat/image-preview`, `/carousel`, `/bottom-sheet` and `/swipe-cell` under the same package prefix as needed. See `examples/wechat/presets.json` and `presets.wxml`. Provide a height for both galleries and handle row deletion in the page. On motion components, choose `sync-mode="interval"` with `sync-interval` in milliseconds for periodic WXS reads. Call `startProfile()` and `stopProfile()` around live input. Use `replayScenario()` with `ScenarioStep` from `@one-touch/wechat` to simulate input, timed commands, resize and visibility without host writes. Group commands take a gesture ID in `target`. See `examples/wechat/scenario.ts`.

For fitted images give the host a definite size, set `fit="contain"`, original dimensions and `auto-bounds`. Narrow selections with `isTransformInstance` from `@one-touch/wechat`. Pass client coordinates to `zoomTo` and `screenToContent`. Call `refreshBounds()` after layout changes. For a carousel register `@one-touch/wechat/gesture-group`, set unique `gesture-id` values, use `handoff` on the image and `wait-for` on the outer draggable. Inspect the group's `replay(frames)` for competing IDs. Grouped contacts run in the logic layer. For independent coordinators enable inertia, use `handoff-mode="momentum"`, forward each event detail once to `consume` and interrupt the receiver on new input.

Install `@one-touch/wechat` and build npm in DevTools. Register the package paths ending in `/gesture`, `/draggable` and `/transform` in the page JSON. Bind `singletap`, `doubletap`, `longpress` and `swipe` on the gesture component. For an existing component use `Behavior(createGestureBehavior())` from the package root and bind `otTouchStart`, `otTouchMove`, `otTouchEnd` and `otTouchCancel` to one view. Catch native longpress with `otStopLongPress` to avoid duplicate events. The Behavior cancels on hide and destroys on detach.

Select recognizers with the `gestures` array. The defaults are `tap` (including double taps), `longPress` and `swipe`. Other options are `pan`, `pinch` and `rotate`. With at least two recognizers, set `composition` to `race`, `exclusive` or `simultaneous`. Changing the configuration replaces the session.

Both motion components catch moves. Use `render-mode="auto"` for WXS on WebView and Worklet on Skyline with JS fallback. Explicit modes are `js`, `wxs` and `worklet`. Enable `setting.compileWorklet` in the WeChat project. For Skyline pages, set `"lazyCodeLoading": "requiredComponents"` in `app.json`. Set numeric bounds and `axis="auto"` for direction locking. Enable `emit-move` only for live updates. Set `move-interval` in ms (16 by default, 0 for every move). The final event bypasses throttling.

For nested drags set numeric `axis-threshold` and enable `handoff` on draggable or transform in pan mode. Listen for `handoff` and subtract vertical `detail.delta` from the outer scroll offset, clamped to its range. A perpendicular drag has reason `direction`. Overflow at a bound has reason `edge` and takes precedence over rebound. Use `replayPan(frames)` on the component to inspect one trace from its committed position without dispatching events.

Set `gestures` on the gesture component or Behavior and choose `composition` from `race`, `exclusive` (array priority) or `simultaneous`. For draggable and transform pan, set `direction`, `max-angle`, `min-distance`, `min-velocity`, `activation-delay`, `min-pointers` and `max-pointers` as needed. Check `decision` in replay and listen for `activate`, `fail` and `cancel`. Register `@one-touch/wechat/scroll-coordinator` for a native scroll viewport. Supply `extents` outermost first, choose `strategy="bidirectional"` for sheets, enable optional `inertia` and `snap`, and call `refresh()` after asynchronous layout changes. Pass a child handoff to `consume(event.detail)` once.

Use `getState()`, `setTransform()`, `animateTo()`, `stop()` and `cancel()` on motion instances. Enable `sync-state` for live WXS reads. Call `replay()` with native frames or a DevTools recording to inspect multi-touch input and release curves on motion components or competition decisions on the gesture Behavior. See `examples/wechat/preview.ts` and `examples/wechat/trace.ts`. Gesture replay preserves `isHandoff` and stops the clock at the last frame if contacts are still down.

On `ot-transform`, choose `gesture` from `pan`, `pinch`, `rotate`, `transform` (default) and `swipe`. Bind the gesture name for moves and append `end` for release or cancellation. Check `detail.cancelled`. Swipe emits only `swipe` on success. Draggable emits `drag` and `dragend`. Changing modes, disabling or hiding discards uncommitted changes. The Behavior also accepts `disabled`.

Enable `inertia`, numeric `rebound` in px and arrays `snap-x` or `snap-y` on draggable or transform/pan surfaces. End events carry the release position. Listen for `settle` to persist the final animated position. No settle event follows an interrupted animation or a release without animation.

## ArkUI and game engines

The [platform examples](https://one-touch.ntnyq.dev/develop/compatibility#engine-input) use one session per surface. For ArkUI copy local vp coordinates and contact IDs, divide the event timestamp in nanoseconds by 1,000,000 and remove lifted IDs from the active list. In Phaser use Scene pointer IDs, handle outside release and cancel on blur or scene suspension. In Cocos Creator read the UI node's current touch, convert positive Y up to positive Y down and dispose on disable. Keep the adapter's active contacts and manager in sync by cancelling through the binding.
