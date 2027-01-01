# @one-touch/miniprogram

[`@one-touch/wechat`](./wechat.md) · Native WeChat components, Behavior and WXS transforms.

Run `pnpm add @one-touch/miniprogram` and import `createTouchHandlers` from that package. If you already use `one-touch`, import the function from `one-touch/miniprogram`.

Use one [gesture manager](../guide/composition.md) per component with `createTouchHandlers(manager)`. Forward `touchcancel` to discard pending decisions and stop hold timers.

`createTouchHandlers(gesture)` returns four independent callbacks. Create them once per component. Forward the original event with a millisecond `timeStamp`, `touches` and `changedTouches`. Contacts use `identifier`, `clientX`, `clientY` and optional `force`. Each handler preserves `rawEvent` and returns the accepted frame or `undefined` for ignored input.

| Component event | Handler       | Phase  |
| --------------- | ------------- | ------ |
| touchstart      | onTouchStart  | start  |
| touchmove       | onTouchMove   | move   |
| touchend        | onTouchEnd    | end    |
| touchcancel     | onTouchCancel | cancel |

Scrolling and propagation belong to the host. Use `bindtouchmove` in WeChat or `catchtouchmove` to stop bubbling on the surface. Call `cancel()` when hidden and `destroy()` on unload. On a device test gestures in a scrolling list, backgrounding, unmount during a hold and re-entry.

## Exports

- **Functions** [`bindMiniGame`](../api/miniprogram.md#bind-mini-game), [`createTouchHandlers`](../api/miniprogram.md#create-touch-handlers)
- **Types** [`MiniGameTarget`](../api/miniprogram.md#mini-game-target)

## Native WeChat

Place the page script beside its WXML and bundle the script with a build tool that resolves npm subpaths.

<<< ../../examples/wechat/index.wxml{html}

<<< ../../examples/wechat/index.ts

## Taro React

Taro View declares generic events. Narrow them by checking both contact lists. The [React Hook](react.md) keeps handlers stable across renders and destroys the session on unmount.

<<< ../../examples/taro-react/src/Surface.tsx

## Taro Vue / uni-app Vue 3

Both frameworks use the same [Vue composable](vue.md). Bind each template event separately.

Cancel the session on page hide with Taro’s `useDidHide` or uni-app’s `onHide`. See [host builds and simulator checks](../develop/compatibility.md).

### Taro Vue

<<< ../../examples/taro-vue/src/Surface.vue

### uni-app Vue 3

<<< ../../examples/uni-app/src/Surface.vue

Attach `recorder.onInput` when creating the session. Save the JSON after the final lift to reproduce a device gesture in Vitest. See [Recording, playback and debugging](devtools.md).

## Page events and mini games

A second `bindMiniGame` call for the same host and session throws before adding listeners. Unbind before rebinding. Different sessions can share a host.

Use `createTouchHandlers` for Alipay, Douyin and Mpx pages with the same touch fields. For a WeChat mini game, `bindMiniGame(target, gesture)` accepts a `MiniGameTarget<T>` with paired `onTouch*` and `offTouch*` methods. Its cleanup removes only this binding and calls `gesture.cancel()` once. Call `gesture.destroy()` when disposing the scene.

[Platform compatibility](../develop/compatibility.md)

## Integration and upgrades

Both `@one-touch/miniprogram` and `one-touch/miniprogram` export `createTouchHandlers`, `bindMiniGame` and the type `MiniGameTarget`. The example also uses `one-touch` for session creation.

```ts
import { bindMiniGame } from '@one-touch/miniprogram'
import type { MiniGameTarget } from '@one-touch/miniprogram'
import { createGesture } from 'one-touch'

export function mount(host: MiniGameTarget) {
  const gesture = createGesture({ onTap: frame => console.log(frame.center) })
  const unbind = bindMiniGame(host, gesture)
  return () => {
    try {
      unbind()
    } finally {
      gesture.destroy()
    }
  }
}
```

[Release checks and compatibility](../develop/release.md)

## WeChat WXS {#wxs}

For single-finger pan set `data-axis-threshold="{{8}}"` and `data-handoff="{{true}}"`. Implement `forwardHandoff({ id, handoff })` to consume the remaining displacement using `handoff.axis` and `handoff.delta`. When using `data-direction`, `data-max-angle`, `data-min-distance`, `data-min-velocity`, `data-activation-delay`, `data-min-pointers` or `data-max-pointers`, implement `reportDecision({ id, decision })` to receive activation, failure or cancellation.

For raw WXS nodes use `data-inertia="{{true}}"`, `data-snap-x="{{[0, 80, 160]}}"`, `data-snap-y` and `data-rebound="{{36}}"` for translation physics. Implement `releaseTransform({ id, view })` for the start of an animation and `settleTransform({ id, view })` for the final position. Releases without animation and cancellations still use `commitTransform`. The native WeChat components supply all three handlers.

Bind all four touch phases on a node to one of `motion.pan`, `motion.pinch`, `motion.rotate` or `motion.swipe` to isolate a gesture. Alternatively bind `motion.transform` with `data-gesture`. Increment `data-revision` and restore the committed style when switching gestures. Use `data-axis="auto"` to lock translation. Set `data-emit-move="{{true}}"` and `data-move-interval="{{50}}"` to call `previewTransform` at most once per 50 ms. Override the method with `data-move`. A qualifying swipe calls `commitSwipe({ id, swipe })` only. Override it with `data-swipe-commit`.

When binding `transform.wxs` directly, set `data-drag-only="{{true}}"` to cancel on a second finger. Use `data-axis="x"` or `data-axis="y"` to restrict translation, or `data-rotatable="{{false}}"` to disable rotation while preserving pinch zoom.

Copy `transform.wxs` from the installed `@one-touch/miniprogram` package root next to the page. Include `<wxs module="motion" src="./transform.wxs" />` and bind all four touch phases to `motion.transform`. Initialize each node with `data-x`, `data-y`, `data-scale` and `data-rotation`. One finger translates. Two fingers move the center and scale and rotate about the element center. The page receives `id, x, y, scale, rotation, cancelled` in `commitTransform` (override with `data-commit`) on release, in pixels, scale factor and degrees. Cancellation or a third finger restores the starting transform. Remove the node with `wx:if` on hide and restore committed values on remount. See `examples/wechat/render.wxml`.

Use a distinct `data-id` on each WXS node. Set numeric `data-origin-x` and `data-origin-y` to its untransformed center in client pixels to keep the pinch focus fixed. Optional `data-min-x`, `data-max-x`, `data-min-y`, `data-max-y` constrain translation. Set positive `data-min-scale` and `data-max-scale` for zoom. To replace the transform externally, update the style and dataset together and increment `data-revision`. The next event discards the previous session. Normal lifts include final `changedTouches` coordinates.

For independent photos, bind each item separately and use the returned `id` to update only the matching photo. Keep the untransformed center in client coordinates.

```xml
<wxs module="motion" src="./transform.wxs" />
<view wx:for="{{photos}}" wx:key="id" data-id="{{item.id}}"
  data-x="{{item.x}}" data-y="{{item.y}}" data-scale="{{item.scale}}"
  data-rotation="{{item.rotation}}" data-revision="{{item.revision}}"
  data-origin-x="{{item.cx}}" data-origin-y="{{item.cy}}"
  style="transform:translate({{item.x}}px,{{item.y}}px) rotate({{item.rotation}}deg) scale({{item.scale}})"
  bindtouchstart="{{motion.transform}}" catchtouchmove="{{motion.transform}}"
  bindtouchend="{{motion.transform}}" bindtouchcancel="{{motion.transform}}">
  <image src="{{item.src}}" />
</view>
```

## Final contact geometry

TypeScript, native UTS and WXS measure the final coordinates before removing contacts. For a horizontal pair moving from (0, 10) to (0, 30) on lift, the center moves 10 px and the scale reaches 3. If either separation is below 0.000001 input units, that step contributes translation only. Compare raw values with WXS bounds and focal correction disabled. WXS commits the constrained view, UTS reports cumulative motion and TypeScript also exposes the matrix. For one finger, compare UTS release displacement with TypeScript movement.

## uni-app x UTS {#uts}

For uni-app x copy `native.uts` from the root of `@one-touch/miniprogram`. Import `NativeGesture` and `NativeOptions` locally. Pass `new NativeOptions()` as the optional second constructor argument. Defaults are `tapDuration` 250 ms, `holdDelay` 500 ms, `panThreshold` 8 px, `swipeDistance` 30 px, `swipeDuration` 500 ms and `swipeVelocity` 0.3 px/ms. Use finite nonnegative values. Call `feed(phase, event)` with both touch lists, `cancel()` on hide and `destroy()` on unload.

## Interruptions

`normalizeTouch` checks timestamps, coordinates, IDs and supplied pressure for finite numbers. Each list must contain distinct IDs and have a nonnegative safe integer length with no missing contacts. Missing events or lists also fail validation. For invalid `start` and `move`, the session ignores the empty input and keeps the previous frame. Invalid `end` and `cancel` produce an empty cancellation using the last center. The manager clears pending recognition. The input retains the host event in `rawEvent`. Plugin and callback errors still clear the manager session and propagate to the caller.

Forward all four events. On hide call `cancel()`. On unload destroy the instance. Mini game cleanup removes listeners and calls `cancel()` even if removal throws. DOM unbind resets silently.
