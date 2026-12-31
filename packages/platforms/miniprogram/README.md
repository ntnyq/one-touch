# @one-touch/miniprogram

English · [简体中文](README.zh-CN.md) · [Documentation and examples](https://one-touch.ntnyq.dev/packages/miniprogram)

Run `pnpm add @one-touch/miniprogram` and import `createTouchHandlers` from that package. If you already use `one-touch`, import the function from `one-touch/miniprogram`.

`createTouchHandlers(gesture)` returns four independent callbacks. Create them once per component. Forward the original event with a millisecond `timeStamp`, `touches` and `changedTouches`. Contacts use `identifier`, `clientX`, `clientY` and optional `force`. Each handler preserves `rawEvent` and returns the accepted frame or `undefined` for ignored input.

| Component event | Handler       | Phase  |
| --------------- | ------------- | ------ |
| touchstart      | onTouchStart  | start  |
| touchmove       | onTouchMove   | move   |
| touchend        | onTouchEnd    | end    |
| touchcancel     | onTouchCancel | cancel |

Scrolling and propagation belong to the host. Use `bindtouchmove` in WeChat or `catchtouchmove` to stop bubbling on the surface. Call `cancel()` when hidden and `destroy()` on unload. On a physical device, test two-finger gestures in a scrollable list, switching to the background, unmounting during a hold and reopening the page.

Attach `recorder.onInput` when creating the session. Save the JSON after the final lift to reproduce a device gesture in Vitest. See [Recording, playback and debugging](https://one-touch.ntnyq.dev/packages/devtools).

## Exports

- **Functions** `bindMiniGame`, `createTouchHandlers`
- **Types** `MiniGameTarget`

## Page events and mini games

Use `createTouchHandlers` for Alipay, Douyin and Mpx pages with the same touch fields. For a WeChat mini game, `bindMiniGame(target, gesture)` accepts a `MiniGameTarget<T>` with paired `onTouch*` and `offTouch*` methods. Its cleanup removes only this binding and calls `gesture.cancel()` once. Call `gesture.destroy()` when disposing the scene.

[Platform compatibility](https://one-touch.ntnyq.dev/develop/compatibility)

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

[Release checks and compatibility](https://one-touch.ntnyq.dev/develop/release)

Copy `transform.wxs` from the installed `@one-touch/miniprogram` package root next to the page. Include `<wxs module="motion" src="./transform.wxs" />` and bind all four touch phases to `{{motion.transform}}`. Initialize each node with `data-x`, `data-y`, `data-scale` and `data-rotation`. One finger translates. Two fingers move the center and scale and rotate about the element center. The page receives `id, x, y, scale, rotation, cancelled` in `commitTransform` (override with `data-commit`) on release, in pixels, scale factor and degrees. Cancellation or a third finger restores the starting transform. Remove the node with `wx:if` on hide and restore committed values on remount. See `examples/wechat/render.wxml`.

Use a distinct `data-id` on each WXS node. Set numeric `data-origin-x` and `data-origin-y` to its untransformed center in client pixels to keep the pinch focus fixed. Optional `data-min-x`, `data-max-x`, `data-min-y`, `data-max-y` constrain translation. Set positive `data-min-scale` and `data-max-scale` for zoom. To replace the transform externally, update the style and dataset together and increment `data-revision`. The next event discards the previous session. Normal lifts include final `changedTouches` coordinates.

For uni-app x copy `native.uts` from the root of `@one-touch/miniprogram`. Import `NativeGesture` and `NativeOptions` locally. Pass `new NativeOptions()` as the optional second constructor argument. Defaults are `tapDuration` 250 ms, `holdDelay` 500 ms, `panThreshold` 8 px, `swipeDistance` 30 px, `swipeDuration` 500 ms and `swipeVelocity` 0.3 px/ms. Use finite nonnegative values. Call `feed(phase, event)` with both touch lists, `cancel()` on hide and `destroy()` on unload.

## Final contact geometry

TypeScript, native UTS and WXS measure the final coordinates before removing contacts. For a horizontal pair moving from (0, 10) to (0, 30) on lift, the center moves 10 px and the scale reaches 3. If either separation is below 0.000001 input units, that step contributes translation only. Compare raw values with WXS bounds and focal correction disabled. WXS commits the constrained view, UTS reports cumulative motion and TypeScript also exposes the matrix. For one finger, compare UTS release displacement with TypeScript movement.

## Interruptions

`normalizeTouch` converts an invalid release or cancellation to an empty cancel frame when coordinates or time are nonfinite or active IDs repeat. A missing list or contact, or a list length outside the nonnegative safe integer range, triggers cancellation in any phase. The session reuses its last center, clears pending recognition and retains the host event in `rawEvent`. A manager clears its session and rethrows the original plugin or callback error.

Forward all four events. On hide call `cancel()`. On unload destroy the instance. Mini game cleanup removes listeners and calls `cancel()` even if removal throws. DOM unbind resets silently.
