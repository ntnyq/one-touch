# Roadmap

See the [current API](../guide/api.md). Stage 10 adds automated release checks. Device sign-off and npm publication are pending. The [workspace](monorepo.md) publishes both `one-touch` and individual `@one-touch/*` packages.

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

## Platform priorities

Use [component handlers](../packages/miniprogram.md) for WeChat, Taro and uni-app. The [browser binding](../packages/dom.md) prefers Pointer Events with capture and falls back to Touch Events. Device testing for scroll conflicts and unmounting remains open. See [platform compatibility](compatibility.md) for Alipay, Douyin, Mpx, WeChat mini games, Canvas and WebGL. Verify Kuaishou, Baidu and uni-app x separately.

## Design targets

Preserve the accumulated transform when contacts change. Rebase after coincident contacts and accumulate rotation across full turns. Derive event subscriptions from registered recognizers. Record relative timestamps and contact snapshots without native events. Replay with a controlled clock.

Target gzip sizes of 3 KiB for core and 8 KiB for common gestures, frame processing P95 of 1 ms on a specified device, and at least 95% algorithm coverage. Measure against a fixed workload before optimization.

Stages 13–15 now provide [viewport motion](../packages/physics.md), [nested routing](../packages/manager.md) and [frame comparison and test generation](../guide/playground.md).

Phase 16 provides [pen and trackpad input](../packages/dom.md), a WeChat WXS comparison, Kuaishou and Baidu projects and a uni-app x touch bridge. See [compatibility](compatibility.md) for device measurements and host verification.

Nested gestures transfer residual movement within a frame. DOM containers use `consumeScroll`. The inspector compares matrices and velocities. See [compatibility](compatibility.md) for the WeChat `transform.wxs` module, standalone uni-app x recognizer and interactive WebGL example.

Stage 14 supports fractional scrolling and optional reverse handoff. Stage 15 compares custom plugin behavior, composition and enabled states. Automated tests run generated Vitest files. Stage 16 includes configurable native UTS, WXS focal zoom and bounds, and a multi-object WebGL example with context recovery.
