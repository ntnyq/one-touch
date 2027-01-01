# Roadmap

See the [current API](../guide/api.md). Stage 10 adds automated release checks. The v0.0.1 tag is published. Device sign-off remains pending. The [workspace](monorepo.md) publishes both `one-touch` and individual `@one-touch/*` packages.

The [plugin development plan](../plans/plugins.md) tracks completed stages 12–19 separately from the project roadmap.

The [public API refactoring plan](../plans/api.md) covers four stages.

| Stage | Scope                                                  | Verification                                                                                              |
| ----- | ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| 1     | Normalization, sessions, tracking and geometry         | No DOM types, reordered contacts, partial lifts, cancellation and isolation                               |
| 2     | Tap, single tap, double tap, long press, pan and swipe | Timer cleanup, exclusive tap outcomes, thresholds and velocity                                            |
| 3     | Pinch, rotate, two-finger pan and transform            | Finger replacement, coincident points and rotation across ±180°                                           |
| 4     | WeChat, mobile web, Taro React/Vue and uni-app Vue 3   | Equivalent traces, scrolling and component cleanup on devices                                             |
| 5     | Manager and custom recognizers                         | Deterministic conflicts and registered event inference                                                    |
| 6     | Vue composables, directives and React hooks            | Rerenders, SSR imports and unmounting                                                                     |
| 7     | Recording, playback and debugging                      | Reproduce recorded gestures at different speeds                                                           |
| 8     | Advanced gestures and physics                          | Sorting, one-handed zoom, springs and decay                                                               |
| 9     | Additional platforms, benchmarks and docs              | Publish device, runtime and framework version matrices                                                    |
| 10    | API stabilization and release                          | Packed declarations, exports, sample builds and device regression tests                                   |
| 11    | Interaction controls                                   | Check pan intent, axis locking, release velocity, per-plugin toggles, option updates and timer cleanup    |
| 12    | Interactive examples and device regression             | Exercise image previews, carousels, drawers and swipe-to-delete in a playground and collect device traces |
| 13    | Viewport and motion                                    | Verify zoom pivots, bounds, inertial snapping, springs and touch interruption                             |
| 14    | Nested gestures and scrolling                          | Test priority across managers, native scroll conflicts and handoff at boundaries                          |
| 15    | Visual debugging                                       | Step through traces, compare configurations and versions, and generate regression tests                   |
| 16    | Platforms and input                                    | Evaluate WXS from device measurements and verify stylus, trackpad and additional platforms                |

Stage 12 adds [Playground](../guide/playground.md) examples for image preview, carousel, bottom drawer and swipe to delete. Automated tests cover zoom limits, direction, release, cancellation and unmount. Track WeChat device traces separately in the [compatibility matrix](compatibility.md).

Stage 11 supports [pan intent and velocity](../packages/recognizers.md) and [runtime controls](../packages/manager.md). `updateOptions()` cancels the session and clears timers when settings change. From this stage onward, test native scrolling, cancellation and unmounting on WeChat for iOS and Android. Retain traces for regression tests, record versions in the [compatibility matrix](compatibility.md) and measure forwarding latency, setData calls per second and frame rate. Stage 10 release sign-off proceeds independently.

Stage 5 separates the [plugin API](plugin-api.md) from the [extension protocol](plugin-protocol.md). See [gesture composition](../guide/composition.md) for working examples.

Stage 6 adds the [Vue composable and directive](../packages/vue.md) and [React Hook](../packages/react.md). Both use [shared bindings](../packages/bindings.md) to dispose sessions on unmount.

Stage 7 adds [recording, playback and debugging](../packages/devtools.md) with reusable JSON fixtures for Vitest.

Stage 8 adds [advanced touch gestures](../packages/recognizers.md), [wheel and hover](../packages/dom.md) and [standalone physics](../packages/physics.md).

Stage 9 adds [platform examples and verification results](compatibility.md) and [reproducible benchmarks](benchmarks.md).

Stage 10 adds [release checks](release.md) for exports, declarations, bilingual examples and bundles.

## Upcoming releases

Versions indicate the intended order of work. Track implementation on the current branch and record tested hosts in the [compatibility matrix](compatibility.md) before release. Keep new recognizers opt-in and preserve preset behavior.

| Stage | Target | Work and acceptance criteria                                                                                                                                                                                                                                                    |
| ----- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 17    | v0.0.2 | Multi-finger tap, long press, pan and plugin bindings are implemented. Recheck input validation, replacement, cancellation, timer cleanup and package imports.                                                                                                                  |
| 18    | v0.1.0 | Start with swipe direction, angle and contact arrival timing, then DOM input filters and accidental clicks after dragging. Check scrolling, cancellation, teardown and WXS latency on WeChat iOS and Android.                                                                   |
| 19    | v0.2.0 | Add edge pan, release-speed flicks, repeated multi-finger taps, holds after dragging and pressure activation. Test short travel, reversals, interruptions and competition.                                                                                                      |
| 20    | v0.3.0 | Reuse mini game bindings for Douyin. Add mini program WebView, PixiJS coordinate mapping and Three.js camera and object examples. Verify teardown and coordinate transforms.                                                                                                    |
| 21    | v0.4.0 | Verify React Native first, then assess SolidJS and Svelte bindings. Test component updates, unmounts and remounts.                                                                                                                                                              |
| 22    | v0.5.0 | Extend frame replay with live contacts, velocity, direction, recognition state, competition outcomes and failure reasons. Add image preview, carousel, canvas, drawer and sorting presets. Collect device traces and measure recognizer time, dispatch count and input latency. |
| 23    | v1.0.0 | Document public API and compatibility commitments. Complete package, example and device regression checks.                                                                                                                                                                      |

### Workspace progress

Stage 17 regression tests cover multi-contact recognition, plugin bindings, contact replacement, cancellation, timer cleanup and packed imports. Stage 18 implements `swipe.direction`, `axis`, `maxAngle`, `minDuration`, group press and release timing, and DOM `pointerTypes`, `preventClick`, `preventContextMenu` and `signal`. The five stage 19 [optional recognizers](../packages/recognizers.md) are implemented. Stage 18 still needs WeChat scroll, cancellation, unmount and WXS latency checks on iOS and Android.

Stage 20 covers [WeChat WebView packaging](compatibility.md#wechat-webview) and Chromium, Firefox and WebKit tests with PixiJS and Three.js. The Douyin Mini Game example passes bundling and simulated input replay, including a pixel ratio change on resume. Generated Alipay and Douyin mini programs pass page lifecycle tests. Loading the hosted page in WeChat and running the game in Douyin developer tools and on devices remain open.

The [API reference](../guide/api.md) describes the new options and their defaults.

- Pan supports per-axis `threshold`, `axisAngle`, `activationDelay`, `maxPointers`, `filterTaps` and `velocityWindow`. Swipe adds `velocityMode` and taps add `minDuration`.
- `createTransformMapper` supports `scaleSensitivity`, `rotationSensitivity`, `snapAngles`, `snapTolerance` and `origin`.
- DOM, React and Vue bindings support `buttons`, `ignore` and `cancelOnLeave`.

The opt-in `createLongPressZoom` and `createMultiFingerTransform` recognizers are implemented. Stage 21 [React Native](../packages/react-native.md) bindings passed simulated touch and React lifecycle tests. Scroll conflicts and interruption on iOS and Android devices remain open.

[SolidJS](../packages/solid.md) and [Svelte](../packages/svelte.md) bindings are available. The [Playground](../guide/playground.md) shows live contacts, speed, direction, recognition results, competition and frame-level failures.

Stage 22 includes [five interaction presets](../packages/one-touch.md) and [H5 and WeChat capture with recognition metrics](../packages/devtools.md). Collection and timing checks on iOS and Android devices remain pending.

Stage 23 defines the [1.x compatibility contract](release.md). Run `pnpm run release:local` to check snapshots, packed exports, both TypeScript resolution modes and examples. Device acceptance remains pending.

P2 adds opt-in [`createCircle` and `createPathGesture`](../packages/recognizers.md#single-contact-strokes). Circle geometry allows any starting angle. Ordered templates preserve stroke direction. Device traces remain pending for threshold calibration.

P2 adds [ArkUI, Phaser and Cocos Creator examples](compatibility.md#engine-input). ArkUI uses a page bridge. Both game engines share contact tracking. Phaser passed drag and blur cancellation tests in Chromium, Firefox and WebKit. ArkUI compilation, Cocos editor runs and device checks remain pending.

### Remaining candidates

- Continue testing WeChat Mini Game Canvas, Alipay, Douyin, Mpx, Kuaishou, Baidu and native uni-app x UTS.

## Platform priorities

Use [component handlers](../packages/miniprogram.md) for WeChat, Taro and uni-app. The [browser binding](../packages/dom.md) prefers Pointer Events with capture and falls back to Touch Events. Device testing for scroll conflicts and unmounting remains open. See [platform compatibility](compatibility.md) for Alipay, Douyin, Mpx, WeChat mini games, Canvas and WebGL. Verify Kuaishou, Baidu and uni-app x separately.

## Design targets

Preserve the accumulated transform when contacts change. Rebase after coincident contacts and accumulate rotation across full turns. Derive event subscriptions from registered recognizers. Record relative timestamps and contact snapshots without native events. Replay with a controlled clock.

Target gzip sizes of 3 KiB for core and 16 KiB for common gestures, frame processing P95 of 1 ms on a specified device, and at least 95% algorithm coverage. Measure against a fixed workload before optimization.

Stages 13–15 now provide [viewport motion](../packages/physics.md), [nested routing](../packages/manager.md) and [frame comparison and test generation](../guide/playground.md).

Phase 16 provides [pen and trackpad input](../packages/dom.md), a WeChat WXS comparison, Kuaishou and Baidu projects and a uni-app x touch bridge. See [compatibility](compatibility.md) for device measurements and host verification.

Nested gestures transfer residual movement within a frame. DOM containers use `consumeScroll`. The inspector compares matrices and velocities. See [compatibility](compatibility.md) for the WeChat `transform.wxs` module, standalone uni-app x recognizer and interactive WebGL example.

Stage 14 supports fractional scrolling and optional reverse handoff. Stage 15 compares custom plugin behavior, composition and enabled states. Automated tests run generated Vitest files. Stage 16 includes configurable native UTS, WXS focal zoom and bounds, and a multi-object WebGL example with context recovery.

## Trial protocol

Allow 30 minutes per host. Record time to first swipe, native vertical scroll and cancel rollback, plus any source reading needed. For failures include package version, host, configuration, minimal input, expected and observed events and a redacted replay. Prioritize blockers shared by two projects. Review continued use across three trials before expanding examples.

The [npm release v0.0.1](https://www.npmjs.com/package/one-touch/v/0.0.1) predates these input and binding fixes. Use the workspace build for trials. The WeChat replay results for iOS and Android are archived for build `ae8f71f`.

## Image preview cancellation experiment

In the Playground, lift one finger after zooming and continue dragging with the other. The transform keeps its current scale and rebases the center. The DOM binding still cancels all contacts on pointer cancellation.

The standalone `examples/vanilla/previewRecovery.ts` experiment accepts complete snapshots and an optional captured ID. On a confirmed two-to-one cancellation it commits the view and cancels the old session once. Pass the surviving ID again on each move. The first valid move seeds a Pan-only handoff from the last mapped position with zero initial velocity. The normal threshold applies. Once Pan starts, release applies the final displacement in `changedPoints`. A release alone cannot start a drag. Tap, hold, swipe and inertia are excluded.

Call `cancel()` on hide, capture loss or nested ownership transfer. Replaced contacts, a second cancellation and three-to-two cancellation never resume. Replay the raw snapshots with ownership metadata. A recorded core cancel alone lacks the survivor. Run `pnpm run test:unit --run previewRecovery` for the comparison.

## Browser scrolling checks

Chromium CDP verified that scrolling a button vertically cancels the press without a tap or delayed hold. The drawer handle uses `pan-x pinch-zoom`. A vertical drag opens the drawer and a predominantly horizontal diagonal drag scrolls only the container.

## P2 integration findings

| Question                                     | Reproduction                                                                                                                                                                                   | Decision                                                                                                                                                          |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Can the pan axis determine browser behavior? | Chromium CDP replayed the same pinch on two horizontal tracks. The carousel kept the viewport scale with `pan-y`. The swipe row allowed zoom with `pan-y pinch-zoom` and kept Delete disabled. | Set `touch-action` per surface. Test both scrolling and zoom.                                                                                                     |
| Should we publish CommonJS builds?           | CommonJS consumers loaded the ESM package on three Node.js versions. Dynamic imports also worked with synchronous ESM loading disabled.                                                        | Keep ESM and collect a failing project and version for hosts requiring synchronous CommonJS. See [compatibility](compatibility.md#commonjs).                      |
| Should we split the aggregate package?       | Installing the default preset from `@one-touch/recognizers` reduced the package count from 13 to 5, including the entry itself.                                                                | Preserve subpaths such as `one-touch/devtools`. Compare [installation sizes](benchmarks.md#installation).                                                         |
| Do we need more adapters?                    | Generated Kuaishou and Baidu pages isolated two instances with the existing handlers. The uni-app x WebView now retains pan movement through the input callback in the same frame.             | Reuse the handlers. Record host and tool versions, event snapshots and lifecycle differences.                                                                     |
| Do we need another recognizer?               | Adding `createMultiFingerSwipe({ pointers: 3 })` to the preset recognized three-finger swipes in both directions.                                                                              | Read cumulative horizontal displacement from `movement.x` in `onMultiFingerSwipe`. Tests cover reordered contacts, cancellation, short movement and the next tap. |

Run `pnpm run test:unit --run bridge.test.ts preset.test.ts`, `pnpm run test:packages` and `pnpm run test:e2e --project chromium-cdp` to repeat the gesture and page tests, package checks and browser replay respectively. The three-finger swipe is a test scenario. Include a minimal project or sanitized trace with expected and actual events in future requests. Prioritize issues shared by two independent projects.

## Native WeChat component priorities

[WeChat components](../packages/wechat.md) have their own priorities. P0 covers native components, Behavior and WXS transforms. P1 adds independent gestures, axis locking, bounds and throttling. P2 adds inertia, snapping, rebound and Skyline Worklet support. P3 adds nested scrolling, dominant axis selection and single-finger trace replay. P4.1 adds directional activation and gesture competition. P4.2 adds multi-level scrolling, bidirectional transfer, decay and snapping. P4.3 adds component state, transform controls and animation interruption. P4.4 adds multi-touch and release replay, competition traces and an inspector page. P5.1 adds adaptive bounds, focal zoom, rotation snapping, coordinate conversion and instance types. P5.2 adds gesture groups, dependency replay, momentum handoff and motion settings. P5.3 adds image preview, carousel, bottom sheet and swipe cell components. P5.4 adds WXS synchronization policies, coalesced JS previews, individual and group scenario replay and profiling. Local builds and automated tests cover these changes. Device measurements on iOS and Android remain pending.
