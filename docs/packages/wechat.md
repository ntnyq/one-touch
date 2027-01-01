# @one-touch/wechat

Run `pnpm add @one-touch/wechat` in the mini program npm directory and choose Tools → Build npm in WeChat DevTools. Register the three components in the page JSON. Each accepts a default slot.

<<< ../../examples/wechat/components.json

<<< ../../examples/wechat/components.wxml{html}

<<< ../../examples/wechat/components.ts

## Events and properties

- `ot-gesture` recognizes single taps, double taps, long presses and swipes in JS. A single tap waits for the double-tap window to close. Events carry `detail.center`. A swipe also reports `movement`, final-frame `direction` and average `velocity` in px/ms.
- `ot-draggable` translates with one finger. Omit `axis` for free movement or set it to `x` or `y`. A second finger cancels the drag.
- `ot-transform` translates with one finger and scales and rotates with two. Set positive `min-scale` and `max-scale` bounds. Scale starts at 1 and `rotatable` defaults to `true`. Set both `origin-x` and `origin-y` to the untransformed center in viewport pixels to preserve the pinch focus. A third finger cancels the transform.

## Rendering and move notifications

`ot-draggable` and `ot-transform` share the same gesture calculations. The default `render-mode="auto"` uses WXS on WebView and prefers Worklet on Skyline. Choose `wxs` for direct style updates or `js` for per-frame `setData`. All paths use `catchtouchmove`. Changing the renderer, gesture or axis discards previews and retains the last committed transform.

Move notifications are off by default. Enable `emit-move` to receive the first move immediately and subsequent moves spaced by `move-interval` in event time (16 ms by default, 0 for every move). Release and cancellation bypass throttling. Cancellation restores the starting view and sets `detail.cancelled`. Transform details include `x` and `y` in pixels, `scale` as a factor and `rotation` in degrees.

| Component    | gesture             | Move      | End          | Behavior                             |
| ------------ | ------------------- | --------- | ------------ | ------------------------------------ |
| ot-draggable | fixed               | drag      | dragend      | One-finger drag                      |
| ot-transform | transform (default) | transform | transformend | Translate, zoom and rotate           |
| ot-transform | pan                 | pan       | panend       | One-finger translation               |
| ot-transform | pinch               | pinch     | pinchend     | Two-finger scale only                |
| ot-transform | rotate              | rotate    | rotateend    | Two-finger rotation only             |
| ot-transform | swipe               | none      | swipe        | One-finger swipe with no view change |

`swipe` requires at least 30 px of displacement and an average speed of at least 0.3 px/ms over a positive duration up to 500 ms. It reports `center`, `movement`, `velocity` and a `direction` based on total displacement. Cancellation or another finger suppresses the event. Isolated zoom and rotation require a pair and finish on the last lift.

Translation starts at (0, 0). Set `axis="auto"` to lock to the dominant axis of the first nonzero movement per gesture, with horizontal winning ties. Use `min-x`, `max-x`, `min-y` and `max-y` for bounds. Hiding the page discards previews. Remounting restores initial values. All three components and the Behavior support `disabled`, which interrupts active gestures and cancels pending events.

## Inertia, snapping and rebound

Translation physics is opt-in for `ot-draggable` and the `pan` and `transform` modes of `ot-transform`. Scale and rotation stay fixed unless scale rebound or angle snapping is enabled.

| Property           | Type     | Behavior                                                                                                                                        |
| ------------------ | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `inertia`          | Boolean  | Project the latest single-finger velocity, capped at ±3 px/ms per axis. Discard samples older than 80 ms and reset velocity on contact changes. |
| `snap-x`, `snap-y` | Number[] | Select the nearest in-range target in pixels for each active axis. The first point wins ties. A locked axis stays fixed.                        |
| `rebound`          | Number   | Set a positive overscroll extent in pixels. Release returns the view inside its bounds. Use 0 for hard limits.                                  |

```xml
<ot-draggable axis="x" min-x="{{0}}" max-x="{{160}}"
  inertia="{{true}}" snap-x="{{[0, 80, 160]}}" rebound="{{36}}"
  bind:dragend="report" bind:settle="report">
  <view>Drag horizontally and release</view>
</ot-draggable>
```

The engine projects exponential decay, applies bounds and selects snap points. A corrected destination defaults to a critically damped 600 ms spring. The ordinary `dragend`, `panend` or `transformend` reports the release position immediately. An animation that runs to completion emits one `settle` with final `{ x, y, scale, rotation }`. A new contact takes over at the latest displayed position. Cancellation, disabling, mode changes, hide and detach discard pending results. Move throttling does not affect animation frames.

## Nested scrolling and trace replay

Use these options on `ot-draggable` or `ot-transform` with `gesture="pan"`. The default `axis-threshold` is 0 and `handoff` is off.

```xml
<ot-draggable id="child" axis="y" axis-threshold="{{8}}" handoff="{{true}}"
  min-y="{{-64}}" max-y="{{64}}" bind:handoff="onHandoff">
  <view>Drag</view>
</ot-draggable>
```

- Measure from contact start. When the larger absolute displacement reaches the threshold in pixels, apply the full displacement. Ties favor x. Lifting below the threshold emits no drag events. With the threshold alone, select `axis="auto"` to lock the dominant axis.
- With `handoff` enabled, choose the dominant axis once per contact. Motion perpendicular to a fixed axis goes to the parent (`reason: 'direction'`) without child drag events. Otherwise the child moves first and forwards any excess at a bound in the same frame (`reason: 'edge'`). Handoff disables elastic overscroll. Reversing direction immediately moves the child again.
- The `handoff` event carries `axis`, `delta` and `reason` in `detail`. The unconsumed finger displacement in pixels is positive right or down. Only nonzero deltas fire, including on lift, independently of move throttling. Cancellation restores the child and preserves previous parent scrolling.
- Components still use `catchtouchmove`. Handle `bind:handoff` in the parent. For vertical motion clamp `scrollTop - delta` to the scroll range and update the outer `scroll-view` through `scroll-top`. Track native scrolling using `bindscroll`.

Call `this.selectComponent('#child').replayPan(frames)` for one drag. Supply chronological frames with `type`, `timeStamp` (ms), `touches` and `changedTouches`. Contacts carry `identifier`, `clientX` and `clientY`. Each result has a timestamp and optional `view` and `handoff`. JS replay starts from the committed view and ends at lift or cancellation without updating styles, emitting events or animating release. Other gesture modes return an empty array.

Run `pnpm run example:wechat` and open the nested scrolling page. The initial vertical trace travels 110 px upward. The child ends at −62 px and forwards −32 px and −16 px.

<<< ../../examples/wechat/nested.wxml{html}

<<< ../../examples/wechat/nested.ts

<<< ../../examples/wechat/panTrace.ts

## Composition and activation

`ot-gesture` and `createGestureBehavior()` accept a `gestures` array and `composition`. Select `tap`, `doubleTap`, `longPress`, `swipe`, `pan`, `pinch` or `rotate`. Tap and double tap share one recognizer with `singletap` and `doubletap` notifications. Duplicate and unknown names are ignored. Omitting the array or providing no known names preserves the default tap, hold and swipe recognizers. Changing the selection clears pending timers.

- `race` selects the first recognizer to emit.
- `exclusive` uses array order as priority and holds lower-priority events until earlier recognizers fail.
- `simultaneous` allows concurrent recognition, for example pinch and rotation.

Listen for `panstart`, `pan`, `panend` and `pancancel`. The `pinch` and `rotate` events report `scale` and `rotation` (degrees). For automatic movement use `ot-draggable` or `ot-transform` with `gesture="pan"`. Both support the following optional conditions.

| Property                       | Rule                                                                                                                          |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `direction`                    | Initial direction of `left`, `right`, `up` or `down`. Reversal is allowed after activation.                                   |
| `max-angle`                    | Maximum deviation from the requested direction or axis in degrees, from 0 to 90 inclusive.                                    |
| `min-distance`, `min-velocity` | Straight-line distance (px) and average speed (px/ms) from the starting point.                                                |
| `activation-delay`             | Activate on the next qualifying input frame after this delay in ms.                                                           |
| `min-pointers`, `max-pointers` | Start timing at the minimum count and track the first contact by ID. Minimum defaults to one and maximum defaults to minimum. |

When conditions are configured, listen for `activate`, `fail` and `cancel`. Failures and cancellations include `detail.reason`. Pending distance, speed or time requirements wait for later frames. Direction and angle conflicts fail immediately and can still pass movement through `handoff`. Excess contacts cancel and restore an active drag. Lifting the primary finger or dropping below the minimum ends it normally. Each `replayPan` sample can include a `decision`.

## Scroll coordinator

Register `"ot-scroll-coordinator": "@one-touch/wechat/scroll-coordinator"` under `usingComponents`. The coordinator measures its internal `scroll-view` and content to calculate the list range. Call `this.selectComponent('#list').refresh()` after asynchronous content changes layout.

```xml
<ot-gesture gestures="{{['swipe', 'pan']}}" composition="exclusive"
  bind:swipe="report" bind:pan="report">
  <view>Swipe or pan</view>
</ot-gesture>
<ot-scroll-coordinator id="list" strategy="bidirectional" size="{{300}}"
  extents="{{[80, 40]}}" inertia="{{true}}" snap="{{true}}" bind:change="onChange">
  <view wx:for="{{rows}}" wx:key="*this">{{item}}</view>
</ot-scroll-coordinator>
```

`axis` defaults to `y` and also supports `x`. The defaults for `size` and `axis-threshold` are 240 px and 6 px. Set `extents` to an array of outer travel distances in pixels, outermost first. The viewport translates by their combined offset. An upward drag of 150 px in the example expands the sheet by 80 px, collapses another 40 px and scrolls the list by 30 px. Read individual offsets, total outer displacement and list position from `change.detail.layers`, `offset` and `position`.

| `strategy`              | Allocation                                                                                    |
| ----------------------- | --------------------------------------------------------------------------------------------- |
| `child-first` (default) | List first, then enclosing layers from inside out.                                            |
| `parent-first`          | Outermost layer first, list last.                                                             |
| `bidirectional`         | Up or left expands from outside in. Reverse motion returns the list to its origin first.      |
| `direction`             | Lock the dominant axis. Use child-first for matching motion and forward perpendicular motion. |

The `handoff` event reports remaining displacement. Chain separate containers by calling the next coordinator's `consume(event.detail)` from the page. The return value is the residual. Forward each residual only once. Optional `inertia` carries one decay curve across layers. Optional `snap` settles each outer layer at its nearest endpoint after release or decay. Both default to off. New contacts, hide, detach and measurement interrupt animations.

Run `pnpm run example:wechat` and open the composition and drawer page to switch policies, swipe to delete, hold for 400 ms before dragging and scroll the drawer in both directions.

<<< ../../examples/wechat/coordination.json

<<< ../../examples/wechat/coordination.wxml{html}

<<< ../../examples/wechat/coordination.ts

## Component controls and multi-touch replay

After page `onReady`, use `selectComponent` to access a `draggable` or `transform` instance. The example accepts a native touch array or a OneTouch DevTools recording as `recording`.

```js
const photo = this.selectComponent('#photo')
photo.setTransform({ x: 20 })
photo.animateTo({ scale: 2, rotation: 90 }, { duration: 400 })
const samples = photo.replay(recording, {
  includeAnimation: true,
  includeDecisions: true,
  frameInterval: 16,
})
const { events, decisions } =
  this.selectComponent('#competition').replay(recording)
```

- `getState()` returns `gesture`, `renderer`, `enabled`, `active`, `animating` and `transform`. `getTransform()` returns a separate snapshot. WXS synchronizes at contact changes and recognition decisions and estimates release progress from elapsed time. Use `sync-state="{{true}}"` to read or stop during movement. Each move then makes one extra call to the logic layer.
- `setTransform(patch)` commits selected fields immediately. Use pixels for translation, degrees for rotation and a positive scale. Draggable only changes translation. Updating position or scale limits interrupts motion and clamps the committed view.
- `animateTo(patch, { duration })` defaults to 300 ms. Zero finishes immediately. Completion emits one `settle`. Commands use a shared Worklet clock when available on Skyline and a JS timer otherwise. A new touch resumes at the interrupted position.
- `stop()` keeps the sampled position, `cancel()` restores the last commit and `reset()` restores the initial transform within bounds. `disable()` pauses input and `enable()` resumes it subject to the parent’s `disabled` property.

`replay(source, options)` computes synchronously from the committed position without changing the live component, dispatching events or scheduling animations. Native frames follow `replayPan`. DevTools recordings use `{ version: 1, frames }`. Each frame has a `type` (`start`, `move`, `end`, `cancel`), a nondecreasing `timeStamp` in ms, `points` and `changedPoints`. Use `{ id, x, y }` for contacts. Preserve identifiers during finger replacement and include the final coordinates in changed contacts on lift.

Motion components default to the current gesture. Override it with `gesture`. Samples report input, transforms and handoff in time order. Enable `includeDecisions` for axis, activation decisions, consumed and remaining displacement. Enable `includeAnimation` for inertia, snapping and rebound with `animation` and `settle` samples. The default `frameInterval` is 16 ms with a minimum of 1 ms. The next touch interrupts an unfinished release. On the gesture component and Behavior, `replay(source)` uses a private logical clock and returns `events` and `decisions` for inspecting competition and delayed taps.

Gesture replay preserves `isHandoff` so transferred contacts cannot trigger taps or holds. With contacts still down, the clock stops at the last frame. After release, pending confirmations can finish.

### Image preview

<<< ../../examples/wechat/preview.json

<<< ../../examples/wechat/preview.wxml{html}

<<< ../../examples/wechat/preview.ts

### Trace and competition inspector

<<< ../../examples/wechat/trace.json

<<< ../../examples/wechat/trace.wxml{html}

<<< ../../examples/wechat/trace.ts

## Skyline Worklet

Set `compileWorklet: true` under `setting` in `project.config.json`. For Skyline pages, set `"lazyCodeLoading": "requiredComponents"` in `app.json`. The Skyline example uses `renderer: "skyline"` and `componentFramework: "glass-easel"` with the same template and page script as the WebView example. Drag the orange surface and toggle inertia, snapping and rebound to compare release and resting positions.

With `render-mode="worklet"`, Skyline binds shared values using `applyAnimatedStyle`. JS processes touch input and the UI thread samples the release curve on a shared clock. Missing APIs or requesting Worklet on WebView selects JS. WXS uses render-layer frame callbacks and settles immediately if they are unavailable. The JS driver samples elapsed time with a timer. Local checks cover WXML and WXS compilation, retained Worklet directives, simulated clocks and style cleanup. Device frame rates and latency remain unmeasured.

## Existing components

`createGestureBehavior()` returns options for WeChat's `Behavior`. Each instance owns its timers, cancels on page hide and disposes on detach.

Select recognizers with the `gestures` array. The defaults are `tap` (including double taps), `longPress` and `swipe`. Other options are `pan`, `pinch` and `rotate`. With at least two recognizers, set `composition` to `race`, `exclusive` or `simultaneous`. Changing the configuration replaces the session.

```ts
import { createGestureBehavior } from '@one-touch/wechat'

const options = createGestureBehavior()
```

```js
Component({ behaviors: [Behavior(options)] })
```

```xml
<view bindtouchstart="otTouchStart" bindtouchmove="otTouchMove"
  bindtouchend="otTouchEnd" bindtouchcancel="otTouchCancel" catchlongpress="otStopLongPress">
  <slot />
</view>
```

Run `pnpm run example:wechat`, import `examples/wechat/dist/miniprogram` and open the native components page. The page uses `report` to display event details and `toggle` to exercise remounts.

## Image viewport and coordinates

Give `ot-transform` a definite width and height and let the image fill its slot. Set `content-width` and `content-height` in original image pixels. Missing dimensions use the viewport size. Use `fit="contain"` to show the entire image, `cover` to fill the viewport or `none` for original dimensions. Scale 1 refers to the fitted size. With `auto-bounds`, the rotated axis-aligned bounding box replaces fixed translation limits and each short axis stays centered. Page resize triggers measurement. Call `refreshBounds()` after local layout changes or scrolling moves the viewport center.

A positive `double-tap-scale` toggles between the base and target scales. Double taps and pinches preserve the focal point within translation limits. Set `scale-rebound` to allow elastic overshoot in scale units (default 0). On release, the closest entry in `snap-angles` within `snap-tolerance` degrees wins across full turns. The default list is empty.

Narrow the component with `isTransformInstance(value)`. Set an absolute scale with `zoomTo(scale, focus?)` or multiply it with `zoomBy(factor, focus?)`. The optional focus uses client pixels and defaults to the viewport center. Use `rotateTo(degrees)` for absolute rotation and `fitToView()` to restore the initial view. `screenToContent(point)` maps client pixels to original pixels relative to the top left of the image. `contentToScreen(point)` reverses the mapping.

## Carousel and scroll handoff

Register `ot-gesture-group` as `@one-touch/wechat/gesture-group` in page JSON. Use one group per interaction area. Assign each participating `ot-draggable` or `ot-transform` a unique `gesture-id`. Higher `priority` runs first, with ascending IDs breaking ties. Pass ID arrays to `wait-for` to wait for failure, `simultaneous-with` to allow concurrent recognition and `blocks` to override concurrency. Duplicate IDs and circular waits throw. Disabled and detached members leave the competition. Grouped input runs in the logic layer with JS on WebView and optional Worklet release animation on Skyline. Call the group’s `replay(frames)` to read `accepted`, `failed` and `views` per frame.

With `handoff` enabled on an image, the waiting draggable receives the residual on its axis automatically. Avoid forwarding that distance again. For independent `ot-scroll-coordinator` instances, pass each `handoff` event’s `detail` to the receiver’s `consume` once. The default `handoff-mode` is `distance`. Use `none` to suppress events or `momentum` to include `velocity` (px/ms), `phase` (drag or inertia) and `timeStamp` (ms). Enable `inertia` at both ends. The receiver resumes decay after consuming the full inertia delta. On new contact call `interrupt()` on the other list.

`inertia-options` accepts `maxVelocity` (default 3 px/ms), `velocityWindow` (80 ms) and `deceleration` (velocity retained per ms, strictly between 0 and 1, default exp(-0.005)). For drag and transform, `snap-mode` selects `nearest` (default, closest to the projected destination), `direction` (next point along release), `velocity` (project across multiple stops) or `mandatory` (closest to the lifted position). Set `stiffness`, `damping`, `mass` and `duration` in ms through `spring-options` (defaults 400, 40, 1 and 600). For commands use `photo.animateTo({ scale: 2 }, { type: 'spring', stiffness: 180, damping: 24, duration: 450 })`.

## Gallery, sheet and swipe actions

Register the paths you need in the page’s `usingComponents`. All four accept `disabled`. Run `pnpm run example:wechat` and open the album and bottom sheet page.

| Component path                    | Properties and events                                                                                                                                                                                                                                                                                                          |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `@one-touch/wechat/image-preview` | Set a definite height, an array of image URLs in `images` and a zero-based `current`. Double taps toggle between the base scale and `double-tap-scale` (3). Pinch up to `max-scale` (5). At base scale, swipe horizontally at least 48 px to page or down at least 48 px to emit `close` with `swipe-to-close` enabled.        |
| `@one-touch/wechat/carousel`      | Set a height, `images` and `current`. Enable `circular` for native swiper looping. Both galleries emit `change` with `detail.current`. With looping off, outward horizontal swipes of at least 48 px at either edge emit `handoff` with `current` and signed `delta` in px.                                                    |
| `@one-touch/wechat/bottom-sheet`  | Fixed to the bottom of the page. `snap-points` lists visible heights in px. Unique positive finite heights are sorted ascending, falling back to `[120, 360]`. `initial-index` defaults to 0. A change of stop emits `change` with `index` and `height`. Enable `close-on-swipe` to add a zero-height stop that emits `close`. |
| `@one-touch/wechat/swipe-cell`    | Put row content in the default slot and actions in the `right` slot. `right-width` defaults to 96 px. Listen for `open` and `close` at the endpoints. By default `auto-close` closes the open row on tap. Call `close()` to close it programmatically.                                                                         |

Update the image index on `change`, hide the preview or unmount the sheet on `close` and remove a row in the action button’s tap handler.

## Scenario replay and profiling

Call `replayScenario(steps, { frameInterval, overrides })` on `ot-transform`, `ot-draggable` or `ot-gesture-group`. Replay starts at the committed view with a copy of the settings plus `overrides`. It runs synchronously without rendering, emitting events or scheduling timers. Each sample has `timeStamp`, `type` and `views`. Read `views.self` for a single surface. Group views use gesture IDs and group touch samples include `accepted` and `failed`.

- A `ScenarioStep` of type `touch` accepts `frames: ReplaySource` with times relative to the start of that step. Advance animations with a `wait` step and `duration` in milliseconds. `frameInterval` defaults to 16 ms with a minimum of 1 ms. Replay stops at the last step with a limit of 100000 samples.
- Use `command` with `reset`, `stop`, `cancel`, `zoomTo` (`scale`, optional `focus`), `setTransform` or `animateTo` (`view`, optional animation `options`). Set `target` to the member ID for group commands. `resize` accepts positive `width` and `height` with optional `left` and `top` in px. `hide` interrupts animation and discards pending changes. `show` resumes input.
- On motion components `sync-mode` overrides `sync-state`. WXS mirrors contact starts to interrupt animation. `end` mirrors again on completion or cancellation. `decision` adds contact changes and decisions. `interval` also mirrors the first move and moves at least `sync-interval` apart (50 ms by default). `frame` mirrors every frame. Omit the mode to retain `sync-state` behavior. `emit-move` and `move-interval` control notifications independently. JS skips identical previews and keeps only the latest pending preview while a write is in flight.

Call `startProfile()` on a motion component and `stopProfile()` after interacting. Restarting clears the capture, detaching discards it and stopping an idle capture returns `null`. Reports include `duration` in ms, `setData`, WXS `bridgeCalls` and rates per second. Standalone JS recognition time (`inputMs`), input to preview write callback (`inputToViewMs`), write callback latency (`setDataMs`) and JS timer intervals (`frameMs`) each retain up to 4096 samples with count and P50, P95 and P99. Empty percentiles are `null`. `missedFrameRatio` estimates missed 16 ms timer ticks. Measure actual presentation latency and dropped frames on devices.

### Local regression measurements

The P5.2 baseline and the new implementation received 60 moves of 1 px at 1 ms intervals followed by release at 61 px at 61 ms. Move events were disabled and simulated view callbacks ran every 16 ms. JS `setData` calls fell from 62 to 5. Switching WXS from per-frame synchronization to a 50 ms interval reduced bridge calls from 63 to 5. Both runs finished at 61 px. See `packages/platforms/wechat/tests/scenario.test.ts`.

With the same build settings, the full `dist/miniprogram` directory grew from 251895 to 313807 bytes. Summed per-file gzip sizes increased from 70004 to 89025 bytes.

### Example sources

<<< ../../examples/wechat/presets.json

<<< ../../examples/wechat/presets.wxml{html}

<<< ../../examples/wechat/presets.ts

<<< ../../examples/wechat/scenario.wxml{html}

<<< ../../examples/wechat/scenario.ts

## Exports

- **Functions** [`createGestureBehavior`](../api/wechat.md#create-gesture-behavior), [`isTransformInstance`](../api/wechat.md#is-transform-instance)
- **Types** [`DraggableInstance`](../api/wechat.md#draggable-instance), [`GestureDecision`](../api/wechat-motion.md#gesture-decision), [`GestureInstance`](../api/wechat.md#gesture-instance), [`HandoffDetail`](../api/wechat-motion.md#handoff-detail), [`InertiaOptions`](../api/wechat-motion.md#inertia-options), [`ReplayOptions`](../api/wechat-replay.md#replay-options), [`ReplaySample`](../api/wechat-replay.md#replay-sample), [`ReplaySource`](../api/wechat-replay.md#replay-source), [`ScenarioStep`](../api/wechat-replay.md#scenario-step), [`ScrollCoordinatorInstance`](../api/wechat.md#scroll-coordinator-instance), [`SpringOptions`](../api/wechat-motion.md#spring-options), [`TransformInstance`](../api/wechat.md#transform-instance), [`TransformOptions`](../api/wechat-motion.md#transform-options), [`TransformState`](../api/wechat-motion.md#transform-state)

## Local compiler check

Run the following command from the repository root to check the packed templates and WXS. A nonempty `WECHAT_WCC` takes precedence. Otherwise the test looks for `wcc` in standard WeChat DevTools installations on macOS and Windows. If detection finds no executable, only this check is skipped.

```sh
pnpm run test:packages wechat.release.ts
WECHAT_WCC=/path/to/wcc pnpm run test:packages wechat.release.ts
```
