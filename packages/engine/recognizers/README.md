<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/recognizers</h1>

<p align="center">Use preset gestures or select individual recognizers.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/recognizers"><img src="https://img.shields.io/npm/v/@one-touch/recognizers.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/recognizers"><img src="https://img.shields.io/npm/dy/@one-touch/recognizers.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/recognizers">API Reference</a>
</p>

Built-in recognizers identify their category in `meta.tags`. Configurable recognizers declare `defaults` and validate settings through `resolveOptions` at installation. For example, `createManager({ plugins: [createPinch({ minScale: 0.5, maxScale: 3 })], options: { pinch: { threshold: 0.1 } } })` sets the threshold to 0.1 and keeps the scale range of 0.5 to 3.

## Installation

```sh
pnpm add @one-touch/recognizers @one-touch/manager
```

Pass local plugins to `createBasicGesture({ plugins: [counter] })` to infer their settings, callbacks and extensions alongside the preset. Built-in recognizers retain the native input type in their frame payloads.

With an explicit `createTap()` registration, set matching limits in `options.tap.doubleTap`. Built-in presets keep the top-level `doubleTap` shortcut. Both accept `updateOptions({ tap: { doubleTap: { distance: 16 } } })` to change the distance while preserving the interval.

## Usage

Set `touchAction: 'compute'` to derive scrolling and zoom from enabled recognizers. Use `only: ['pan']` and `pan: { axis: 'x' }` to keep vertical scrolling and viewport pinch zoom. Omit `touchAction` to preserve existing CSS. Explicit CSS values take precedence.

```ts
import { createManager } from '@one-touch/manager'
import { createPan } from '@one-touch/recognizers'

export const gesture = createManager({
  plugins: [createPan({ axis: 'x', threshold: 8 })],
  onPan: event => console.log(event.movement.x),
})
```

Use `createBasicGesture()` for the preset. The example installs only Pan. Call `gesture.destroy()` on disposal.

## Gestures

| Category    | Recognizers                                                               |
| ----------- | ------------------------------------------------------------------------- |
| Tap         | Tap (Single Tap, Double Tap), Multi Tap, Two Finger Tap, Multi Finger Tap |
| Press       | Long Press, Multi Finger Long Press, Press Repeat                         |
| Motion      | Pan, Swipe, Edge Swipe, Multi Finger Swipe                                |
| Multi-touch | Multi Touch, Pinch, Rotate, Two Finger Pan, Multi Finger Pan, Transform   |
| Combined    | Double Tap Pan, Long Press Pan                                            |

Import `createMultiFingerTap`, `createMultiFingerLongPress` and `createMultiFingerPan` from `@one-touch/recognizers` and register them in `plugins`. All three default to two contacts. Pass `{ pointers: 3 }` to recognize three-finger taps, long presses and pans. `onMultiFingerLongPress` receives the latest frame once, 500 ms after all contacts arrive by default.

## Swipe filters and optional gestures

`swipe.direction` accepts `left`, `right`, `up` or `down`. Omit it to allow all directions. `axis` accepts `auto` (default), `x` or `y`. At release the dominant axis follows total displacement, with horizontal winning ties. `maxAngle` limits deviation from that axis to 0–45 degrees (default 45). All filters must match. `minDuration` defaults to 0 ms and cannot exceed `maxDuration`. Actual duration must be positive.

`twoFingerTap` and `multiFinger*` accept `maxPressInterval` between first and last press. Two-finger taps, multi-finger taps, repeated group taps and multi-finger swipes also accept `maxReleaseInterval` between first and last lift. Both limits are inclusive milliseconds and default to `Infinity`.

Import `createEdgePan`, `createFlick`, `createForcePress`, `createMultiFingerMultiTap`, `createPanHold` from `@one-touch/recognizers` and register them in `plugins`. The default preset keeps its nine plugins.

| Factory                     | Options and events                                                                                                                                                                                                                                                                         |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `createFlick`               | Fires `onFlick` when the magnitude of `releaseVelocity` is positive and reaches `velocity` (default 0.5 units/ms). No minimum travel.                                                                                                                                                      |
| `createEdgePan`             | Defaults to `edge: 'left'`, `boundary: 0`, `inset: 24`, `threshold: 8`. Inward travel from the strip must reach the threshold and exceed transverse travel. Emits `onEdgePanStart`, `onEdgePan`, then `onEdgePanEnd` or `onEdgePanCancel`. Supply the actual boundary for right or bottom. |
| `createPanHold`             | After `threshold: 8` units of travel, fires `onPanHold` once after `delay: 500` ms at rest. Moving beyond `tolerance: 4` restarts the timer at the new position.                                                                                                                           |
| `createForcePress`          | Fires `onForcePress` once when one contact reaches `pressure: 0.75`. Set a threshold above 0 and at most 1. Missing pressure never activates.                                                                                                                                              |
| `createMultiFingerMultiTap` | Defaults to `pointers: 2`, `count: 2`, `maxDuration: 250` ms per tap and `tolerance: 10` per finger. Consecutive final lifts must be within `interval: 300` ms and final centroids within `distance: 24`. Resets the count after `onMultiFingerMultiTap`.                                  |

The first three deliver `MotionEvent`. The last two deliver `GestureFrame`.

## Pan, tap and swipe options

- `pan.threshold` defaults to 8 units of radial travel. With `[x, y]`, the absolute dominant component must reach its corresponding threshold. Horizontal wins ties. `doubleTapPan.threshold` supports both forms.
- `pan.axisAngle` limits deviation at the initial axis decision to 0–45 degrees (default 45). Excess deviation rejects the drag for this session. `activationDelay` defaults to 0 ms. Activation requires a qualifying move at or after the delay.
- `pan.maxPointers` defaults to 1 and must be a positive safe integer. When additional fingers are allowed, the first finger supplies the center and motion. Exceeding the limit or lifting the first finger while others remain cancels an active drag.
- `pan.resumeAfterMultiTouch` defaults to `false`. Enable it to start a new drag segment when one finger remains after multi-touch interrupted the drag. Displacement, velocity, axis and activation delay restart at the surviving position. The next qualifying move emits `panStart` followed by `pan`. If `maxPointers` allows the original primary finger to keep dragging, its baseline stays unchanged. Also set top-level `pointerCancel: 'contact'` to resume after cancellation.
- `pan.filterTaps` defaults to false. Enable it to require travel strictly beyond the shared `tap.tolerance` (10 without shared tap state). `pan.velocityWindow` controls only pan release smoothing (60 ms by default, 0 disables smoothing). Both time settings require finite nonnegative values.
- `tap.minDuration` is inclusive, defaults to 0 ms and cannot exceed `maxDuration`. It also applies to `multiTap`, the first tap of `doubleTapPan`, `twoFingerTap`, `multiFingerTap` and `multiFingerMultiTap`. Each tap is timed separately from first press to final release.
- `swipe.velocityMode` compares average speed by default (`'average'`). Choose `'release'` to compare release speed. Direction still follows cumulative travel. Both velocity fields remain available.

## Hold zoom and multi-finger transforms

Register either recognizer in `plugins`. Each emits `Start`, updates without a suffix, `End` and `Cancel`. Restore the initial view on cancellation.

- `createLongPressZoom()` waits for one finger for 500 ms (`delay`) within 10 input units (`tolerance`). Activation fixes `origin` and starts `scale` at 1. Moving up 100 units (`distancePerDoubling`) doubles the scale. Moving down the same distance halves it. `deltaScale` is the ratio to the previous scale. Apply the final scale on release. Another finger cancels zoom. Use a competition rule to choose between pan and zoom.
- `createMultiFingerTransform()` waits for exactly 3 contacts (`pointers`, minimum 2). `maxPressInterval` defaults to unlimited. Starting at full overlap, centroid motion supplies translation and a least-squares fit across all contacts supplies uniform scale and rotation. The first lift includes the released position and ends tracking. Added or replaced fingers cancel it. Apply each `matrix` to the view at activation.

```ts
import {
  createBasicGesture,
  createLongPressZoom,
  createMultiFingerTransform,
} from '@one-touch/recognizers'

const gesture = createBasicGesture({
  plugins: [createLongPressZoom(), createMultiFingerTransform()],
  onLongPressZoom: ({ origin, scale }) => console.log(origin, scale),
  onMultiFingerTransform: ({ matrix }) => console.log(matrix),
})
gesture.destroy()
```

For a failed swipe, the trace reason identifies interruption, duration, distance, speed, axis, direction or angle limits.

## Single-contact strokes

Register these plugins from `one-touch/recognizers` or `@one-touch/recognizers`. Both include the release coordinate and emit once on a match. Cancellation, contact replacement, another finger or more than 2048 points after removing consecutive duplicates rejects the stroke.

- `createCircle()` uses the bounds center and a quarter of the sum of width and height as the radius. `minRadius` defaults to 12 input units. The endpoint gap `maxGap` and radial deviation `maxDeviation` default to 0.5 and 0.18 times the radius. Adjacent samples must span at most 60°, with one net turn within 45° and at most 15° of backtracking. `onCircle` receives `circleCenter`, `radius` and `clockwise` in screen coordinates with positive Y down.
- `createPathGesture({ template })` takes 2 to 2048 ordered finite vertices with positive total length. `minLength` defaults to 24 input units. Both strokes are sampled at 33 equal arc positions, translated to start at zero and scaled to unit length. Matching preserves orientation and drawing order while allowing translation, uniform scaling and variable speed. `onPathGesture` receives the original `pathLength` and normalized RMS `error`. The inclusive `maxError` defaults to 0.06.

```ts
import { createManager } from 'one-touch/manager'
import { createCircle, createPathGesture } from 'one-touch/recognizers'

const gesture = createManager({
  plugins: [
    createCircle(),
    createPathGesture({
      template: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
      ],
    }),
  ],
  onCircle: event => console.log(event.clockwise),
  onPathGesture: event => console.log(event.error),
})
```

## Plugin dependencies and subscriptions

`createTap()` exposes `manager.extensions.tap.hasPendingTap()` while a tap awaits double-tap matching. `createLongPress()` exposes `manager.extensions.longPress.isPending()` to check for a scheduled hold. Reading state alone starts no timers. Either an internal subscription or an application listener can request timed recognition.

Use `createMultiTap()` alone or register `[createLongPress(), createMultiTap()]` in that order. The multi-tap recognizer subscribes to `longPress`, so a recognized hold clears the tap count even without an application `onLongPress` listener.

## Plugin registration order

The default preset takes built-in settings such as `pan` at the top level. Only additional plugins belong in `options`, for example `{ plugins: [edge], pan: { threshold: 8 }, options: { edge: { width: 32 } } }`.

Default dispatch order is `tap`, `longPress`, `pan`, `swipe`, `pinch`, `rotate`, `twoFingerPan`, `transform`, `multiTouch`. Pass `only` to select a subset or `[]` to skip all built-ins. Additional `plugins` always follow in declaration order. Duplicate or unknown names, non-array values and settings for excluded recognizers throw. The `tap` recognizer emits `singleTap` and `doubleTap`. Select `tap` and use the top-level `doubleTap` option to configure pair matching.

`createGesture`, `createBasicGesture` and `createDefaultPlugins` check `options.plugins` after the selected built-ins. Use `createManager` for a fully explicit tuple. Required providers and any installed optional providers must precede their consumers. Pass an inline tuple or preserve it with `as const`. TypeScript checks event names and generated callbacks across the tuple, including any preset plugins. The manager checks dynamic arrays and object identity before setup.

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
