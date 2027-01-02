# Platform compatibility

Tests ran on an Apple M5 Pro with macOS 27.2.1 on arm64. Browser checks used headless Playwright. Component tests used Node.js 26.15.1 and Vitest 5.1.2. Declaration versions and runtime versions are listed separately.

The React CI matrix checks types, hooks, server rendering and integration examples against React 18 and 19. The workspace uses the `react19` catalog by default. The Taro React example stays on `react18` in both jobs.

| Platform                                                          | Environment or dependency                                        | Verification                                                                                                                                           |
| ----------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [Mobile web](../packages/dom.md)                                  | Chromium 161.0.8219.4, Firefox 162.0.1, WebKit 27.2              | Tap, drag and pagehide cleanup. Chromium CDP also checks native scrolling, cancellation and viewport zoom                                              |
| [Desktop web](../packages/dom.md)                                 | Playwright                                                       | Mouse drag, pointer capture, simulated pen input and wheel zoom                                                                                        |
| [React](../packages/react.md)                                     | React 19.3.1, happy-dom 20.14.6                                  | Strict Mode, callback updates, coordinate mapping and unmount                                                                                          |
| [React Native](../packages/react-native.md)                       | React 18 or 19, simulated touch events                           | Touch and lifecycle tests passed. Scroll conflicts and interruptions pending on iOS and Android devices                                                |
| [React Native Reanimated](../packages/react-native-reanimated.md) | React Native Gesture Handler + Reanimated                        | Isolated worklets and Hermes exports verified. [Device performance tests](../packages/react-native-reanimated.md#ui-thread-performance-tests) pending. |
| [Vue](../packages/vue.md)                                         | Vue 3.5.48, happy-dom 20.14.6                                    | Component updates, coordinate mapping, unmount and remount                                                                                             |
| [Angular](../packages/angular.md)                                 | @angular/core 20.3.36, 21.2.28, 22.3.4, happy-dom                | Signal updates during a press and cleanup on disposal                                                                                                  |
| [SolidJS](../packages/solid.md)                                   | solid-js ^1.9.0, happy-dom                                       | Signal updates during a press and cleanup on disposal                                                                                                  |
| [Svelte](../packages/svelte.md)                                   | Svelte ^5.0.0, happy-dom                                         | Action updates during a press, destruction and remount                                                                                                 |
| [WeChat mini program](../packages/miniprogram.md#native-wechat)   | DevTools 2.02.2612020, SDK 3.18.3, miniprogram-api-typings 4.1.3 | Simulator compile, tap, hold, scrolling and relaunch. Injected contact replacement and hide                                                            |
| [WeChat components](../packages/wechat.md)                        | Behavior, WXS                                                    | Component lifecycle, packaged templates and WXS compilation with wcc                                                                                   |
| [WeChat mini game](#wechat-mini-games)                            | DevTools 2.02.2612020, SDK 3.18.3, minigame-api-typings 3.8.24   | Canvas 2D tap, drag and hold in the simulator. Automated cleanup checks                                                                                |
| [Taro React](../packages/miniprogram.md#taro-react)               | Taro 4.3.3, Vite 4.5.14, React 18.3.1                            | weapp build, JSX type check, tap, hold and relaunch in WeChat DevTools                                                                                 |
| [Taro Vue](../packages/miniprogram.md#taro-vue)                   | Taro 4.3.3, Vite 4.5.14, Vue 3.5.48                              | weapp build, tap, hold and relaunch in WeChat DevTools                                                                                                 |
| [uni-app Vue 3](../packages/miniprogram.md#uni-app-vue-3)         | uni-app 5.39, Vite 5.2.8, Vue 3.4.21                             | mp-weixin build, tap, hold and relaunch in WeChat DevTools                                                                                             |
| [uni-app x](../packages/miniprogram.md#uts)                       | UTS 3.0.0-alpha-5040220261229001                                 | Kotlin and Swift generation for the contact module and WebView input tested. Native runs pending                                                       |
| [Alipay mini program](#alipay-axml)                               | AXML                                                             | Bundling, template events, simulated contact reordering, partial lift, hide and remount. Host verification pending                                     |
| [Douyin mini program](#douyin-ttml)                               | TTML                                                             | Bundling, template events, simulated contact reordering, partial lift, hide and remount. Host verification pending                                     |
| [Mpx](#mpx)                                                       | WeChat template syntax                                           | Template events, simulated contact reordering, partial lift, hide and remount. Host verification pending                                               |
| [Douyin mini game](#douyin-mini-game-and-renderer-examples)       | Simulated tt touch API                                           | Pixel ratio mapping and listener cleanup on hide and resume. DevTools and device runs pending                                                          |
| [Kuaishou mini program](#kuaishou-baidu-and-uni-app-x)            | KSML                                                             | Bundling, template bindings, contact replacement, hide and unload tested. Host runs pending                                                            |
| [Baidu Smart Mini Program](#kuaishou-baidu-and-uni-app-x)         | SWAN                                                             | Bundling, template bindings, contact replacement, hide and unload tested. Host runs pending                                                            |
| [Canvas, WebGL](#canvas-and-webgl)                                | WeChat mini game Canvas 2D, affine matrices                      | Simulator drawing, offset, pixel ratio, rotation, skew and inversion. WebGL triangle and reset tests                                                   |
| [HarmonyOS ArkUI](#engine-input)                                  | ArkTS event mapping and ESM bridge                               | Simulated input passed. DevEco Studio compilation and device checks pending                                                                            |
| [Phaser](#engine-input)                                           | Phaser 3.90.0, Chromium, Firefox, WebKit                         | Canvas mouse drag, CDP pinch, cancellation and scene shutdown passed                                                                                   |
| [Cocos Creator](#engine-input)                                    | @cocos/creator-types 3.8.8                                       | Type checks and simulated UI nodes passed. Editor and device runs pending                                                                              |
| [PixiJS](#douyin-mini-game-and-renderer-examples)                 | PixiJS 6.5.10 / Chromium, Firefox, WebKit                        | CSS and parent scaling, cancellation rollback and cleanup passed                                                                                       |
| [Three.js](#douyin-mini-game-and-renderer-examples)               | Three.js 0.188.0 / Chromium, Firefox, WebKit                     | Rotation, camera zoom, rendered rollback and cleanup passed                                                                                            |

Run `pnpm run example:h5` from the repository root and open the Vite URL ending in `/examples/h5/`. Tap inside the surface to read coordinates relative to its top left. See [benchmarks](benchmarks.md) for timing and coverage.

## WeChat Mini Program WebView {#wechat-webview}

Run `pnpm run example:wechat`. Host both files from `examples/wechat/dist/webview/` on a configured HTTPS business domain. Set `WECHAT_WEBVIEW_URL` to the full page URL, rebuild and open the WebView example from the mini program home page. An empty URL shows setup instructions. A load error displays a domain check prompt.

The H5 page binds DOM input directly. Chromium, Firefox and WebKit checks cover taps, page cache restoration and teardown on exit. Run `pnpm run test:packages` to check the bundle, page registration and error handling. The template check uses `WECHAT_WCC` first, then looks for the WeChat DevTools compiler on macOS and Windows. The WeChat simulator (base library 3.18.1) displayed setup instructions for an empty URL. Loading from a business domain remains pending.

The same simulator verified Skyline startup, long press and drag snapping. After a horizontal drag of 75 px, the component emitted `settle` at `x = 80`, `y = 0`.

## Shared gestures and platform checks {#press-surface}

Run `pnpm run example:h5` and find Press and scroll below the transform area. Mini programs use the [Alipay and Douyin templates](#alipay-axml). Both hosts create one instance per surface with the same recognizers and manage their own binding and cleanup.

<<< ../../examples/shared/pressSurface.ts

### Web binding

<<< ../../examples/h5/press.ts

Hiding the document cancels a pending hold. A fresh press can trigger a hold after visibility returns. On `pagehide`, call the returned object's `cancel()` for a cached page and `destroy()` on exit. The upper transform area handles all drags. The lower press area allows vertical scrolling and browser zoom. Menu suppression applies only to the press area.

### Automated checks and device runs

| Environment         | Local checks                                                                                                                                                                                        | Pending on iOS and Android devices                                                                                                                                |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| WeChat WebView page | Chromium, Firefox and WebKit exercise synthetic pen input, holds, horizontal drags, cancelable `contextmenu`, page hide and teardown on the built page. Chromium CDP also checks vertical scrolling | Load the business domain. Press with a stylus on the upper surface and check pressure, tilt and twist. Check the system menu inside and outside the lower surface |
| React Native        | Hermes builds passed for iOS and Android. Simulated input covers interruption before activation, release, background cancellation, duplicate cancellation and the next tap                          | Open `pnpm run example:native` in an Expo development client. Hold, scroll and background the app on Tap, hold or scroll vertically in the scrolling list         |
| Alipay and Douyin   | Node.js runs the generated scripts and checks template bindings, instance isolation, holds, cancellation, hide and remount                                                                          | Preview each app on a device. Drag sideways, scroll up, background during a press and tap after returning                                                         |

A separate Activity on a Pixel 10 emulator (Android 17, API 37, system WebView 145.0.7632.218) loaded the packed HTML and script from local assets. ADB stylus down and up produced `pen` events with pressure 1 and 0. An 850 ms hold displayed `Long press` once. The `contextmenu` event had `defaultPrevented` set inside the press area and cleared outside. A horizontal drag kept the page in place. An upward swipe triggered `pointercancel` and changed `scrollY` from 209.5 to 383.2 CSS px. The next tap succeeded.

A tap displays `Tap`. Hold still for 500 ms. Web and mini programs display `Long press` and keep the result on release. React Native displays `Holding`, then `Released` on lift or `Cancelled` on interruption. Swipe up before 500 ms and check that the page scrolls. Wait 600 ms after release and check for unintended taps or late holds. Tap again after returning. Record the device, OS, host and runtime versions, build ID, steps, expected and observed results. Mark pen input untested if no stylus is available.

Run `pnpm run test` for packed consumers, the generated WebView page and browser interactions. For simulated hosts and preview logic alone, run the following command.

```sh
pnpm run test:unit --run examples/platforms/bridge.test.ts packages/integrations/react-native/tests/native.test.ts examples/vanilla/playground.test.ts
```

### Hold release and interruption {#hold-phases}

Use `onLongPress` for a single action such as opening a menu. To preview while held, commit on release or roll back on interruption, subscribe to the start, end and cancel events of [createLongPressPan()](../api/recognizers-press.md#create-long-press-pan). Early release or interruption emits none of these events. After activation, movement is allowed and another contact cancels the hold. Call `gesture.cancel()` on hide. Reset and destruction are silent. These events cover both interactions, so the default long press remains a single notification.

<<< ../../examples/react-native/TouchSurface.tsx

### Image preview {#preview-bounds}

In the [image preview](../guide/playground.md?scene=preview), pinch off center to 2×, move both fingers, lift one and keep dragging. Add another finger and zoom to 4× without a jump. Pan to an edge and shrink the window. The image should still fill the surface at the same scale. Translation limits use the inner surface width and height, each multiplied by `(scale - 1) / 2`.

## Reproduce in WeChat DevTools

From the repository root, supply a separate test AppID for each project. DevTools automation requires valid IDs. The build writes the configuration under the ignored local `dist` folder and preserves existing configuration when the variables are omitted.

```sh
WECHAT_APP_ID='<mini program AppID>' WECHAT_GAME_ID='<mini game AppID>' pnpm run example:wechat
```

Import and compile `examples/wechat/dist/miniprogram` and `examples/wechat/dist/game` separately. Keep the simulator under test in the foreground. The iPhone 12/13 (Pro) profile reported WeChat 8.0.5 and a pixel ratio of 3. The mini program window measured 390 × 753 logical pixels and the game window measured 390 × 844.

| Action                                                                                             | Simulator result                                                                                            |
| -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Tap once, then hold for 700 ms and release in the mini program                                     | One tap and one hold                                                                                        |
| Increase separation from 10 to 20, lift a finger, replace it and increase separation from 40 to 60 | Injected page handler calls produced scales of 2, 2, 2 and 3. The matrix stayed constant across replacement |
| Call page `onHide()` during contact and wait 700 ms                                                | Session cleared, hold count unchanged                                                                       |
| Run `reLaunch` twice and tap once after each launch                                                | Each new page counted one tap                                                                               |
| Tap (80, 180) in the game, then drag from there to (150, 230)                                      | The canvas showed `tap 240, 540` and `pan 210, 150`. A hold showed `longPress`                              |

`pnpm run test:unit` compares component, Pointer and Touch traces through partial lift, replacement and cancellation. Run `pnpm run test:packages` to build both WeChat projects from archives and mount each three times in a simulated host. These checks cover timers, listeners and pending frames without requiring AppIDs.

The simulator scrolled the page with `pageScrollTo`. Verify competition between drags and list scrolling, OS backgrounding and frame rate on physical devices.

## WeChat builds for Taro and uni-app

Run these commands from the repository root using a mini program test AppID available to the signed-in WeChat DevTools account. The build writes the ID only to local output directories.

```sh
WECHAT_APP_ID='<mini program AppID>' pnpm run example:hosts
pnpm run test:simulator
```

| Project    | Host compiler             | Directory to import in WeChat DevTools  |
| ---------- | ------------------------- | --------------------------------------- |
| Taro React | `taro build --type weapp` | `examples/taro-react/dist`              |
| Taro Vue   | `taro build --type weapp` | `examples/taro-vue/dist`                |
| uni-app    | `uni build -p mp-weixin`  | `examples/uni-app/dist/build/mp-weixin` |

The uni-app example pins the DCloud packages to `3.0.0-5030920261208003`. Both Taro projects use Vite. Taro references `base.wxml` from its page template. uni-app writes the four touch bindings directly into `Surface.wxml`. CI runs `pnpm run test:packages` to verify page registration, scripts, configuration and templates for all three builds without a WeChat login.

The local simulator test uses the authorized `wechatide` CLI. The client name defaults to `one-touch`. Set `WECHAT_IDE_CLIENT` to identify the calling client. The script opens the three projects in sequence, reads the text of `#surface` on `/Surface` and saves screenshots under `.artifacts/hosts/`. All three pages produced the following results with WeChat DevTools 2.02.2612020, SDK 3.18.3 and pixel ratio 3.

1. The page starts with `Tap 0 · Hold 0` and `Ready`.
2. A tap at (110, 130) produces `Tap 1 · Hold 0` and `tap`.
3. Holding at that point for at least one second and releasing produces `Tap 1 · Hold 1` and `longPress`.
4. After `reLaunch`, tapping once produces `Tap 1 · Hold 0` and `tap`.

These results cover the WeChat mini program target. Check other build targets, scroll conflicts on physical devices and OS backgrounding separately.

## Alipay, Douyin and Mpx

Import `page` below and call `Page(page)` in Alipay and Douyin page scripts. The Mpx sample uses WeChat template syntax. Each page owns its session. Forward milliseconds, active touches and changed touches as described in the [event contract](../packages/miniprogram.md).

Run `pnpm run example:platforms` and import `examples/platforms/dist/alipay` and `examples/platforms/dist/douyin` into the respective developer tools. Drag horizontally in the green area and check the cumulative displacement on screen.

### Alipay AXML

<<< ../../examples/platforms/index.axml{html}

### Douyin TTML

<<< ../../examples/platforms/index.ttml{html}

### Mpx

<<< ../../examples/platforms/index.mpx{vue}

### Shared page logic

<<< ../../examples/platforms/page.ts

## WeChat mini games

Call `bindMiniGame` once per scene. Cancel on hide and call `unload()` on exit. This example assumes the drawing buffer scales with device pixel ratio.

<<< ../../examples/platforms/game.ts

<<< ../../examples/platforms/wechatGame.ts

## Canvas and WebGL

Use the surface origin in viewport coordinates and the actual drawing buffer scale. Here `createCanvasMapper` maps viewport point (15, 30) to scene point (3, 6). When the drawing matrix includes the pixel ratio, its inverse converts buffer coordinates back to scene units.

```ts
import { createGesture } from 'one-touch'
import { createCanvasMapper } from 'one-touch/math'

const mapPoint = createCanvasMapper({
  left: 10,
  top: 20,
  pixelRatio: 2,
  matrix: [2, 0, 0, 2, 4, 8],
})
const gesture = createGesture({ mapPoint })
```

For a WebGL buffer with a bottom-left origin, use `matrix: [1, 0, 0, -1, 0, height]` where `height` is the buffer height. Perspective picking requires projection and depth information from the application. Keep the mapping fixed during a session and refresh layout between sessions.

## WeChat device regression on iOS and Android

Use one physical device per OS and record results separately. Run `WECHAT_APP_ID='<mini program AppID>' pnpm run example:wechat` and import `examples/wechat/dist/miniprogram` in WeChat DevTools. Scan the preview code with an authorized account. Select 真机回归与性能采样 on the home page or open `/device`. Tap A once, then hold still for 2.5 seconds. Each counter should increase by one.

| Environment             | Scroll conflicts                                          | OS backgrounding                    | Component removal and remount                                           | Performance                        |
| ----------------------- | --------------------------------------------------------- | ----------------------------------- | ----------------------------------------------------------------------- | ---------------------------------- |
| WeChat on iOS           | Horizontal replay passed, vertical gestures separate      | OS switch passed                    | Three remounts and two returns passed                                   | Six replays per build              |
| WeChat on Android       | Horizontal replay and three system swipes per area passed | OS switch passed                    | Three remounts and two returns passed                                   | Six replays per build              |
| WeChat simulator 3.18.3 | Both bindings checked                                     | Hide callback tested in a mock host | Removed while pressed, one tap after remount increased the count by one | Offset and callback counts checked |

Return the list to the top, wait for scrolling to stop and select 清空采样 (reset) before each case. Page counters are cumulative. 查看数据 (snapshot) shows the current component sample. 复制记录 (copy) copies the current sample, device model, OS, WeChat version, SDK and pixel ratio to the clipboard. Save any required samples before removal.

| Case               | Steps                                                                                                                                                                                            | Acceptance                                                                                                                                                                                         |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vertical scrolling | Swipe up about 80 px in A. Return to the top, reset and repeat in B. Run each three times                                                                                                        | A uses `bindtouchmove` and reports `maxScroll > 0`. B uses `catchtouchmove` and reports `maxScroll = 0`. No accidental taps or holds                                                               |
| Horizontal drag    | Drag right about 100 px in B and return left                                                                                                                                                     | The offset tracks direction, the list stays at the top and each contact has one start and one end or cancel                                                                                        |
| Backgrounding      | Hold A and use another finger to return home within 2 seconds. Stay away for 3 seconds and reopen WeChat. Use the home gesture or Home button on iOS and the home gesture or Home key on Android | Record page hides, `hide` and `cancel`. No delayed tap or hold. One new tap increments once. Retry if the hold fired before switching. Record a cold start separately if the OS recreated the page |
| Component removal  | Select 下次触摸卸载 (remove on next contact), hold A for 3 seconds, release, select 重新挂载 (remount) and tap once. Repeat three times                                                          | Each round adds one removal and one tap, with no new hold. Leave and reopen the page twice and check for duplicate callbacks                                                                       |
| Finger replacement | On the home page, pinch, keep one finger down, replace the other and continue                                                                                                                    | The matrix stays continuous and subsequent scaling uses the new contact distance                                                                                                                   |

### Same-device performance comparison

1. Keep the test page, compiler settings, device, WeChat version, SDK, renderer and refresh rate identical for baseline and candidate. Record revisions, thermal state and power mode. Disable remote debugging and logging. Warm up once.
2. Scroll back to the top and select 连续采集三轮 (collect three runs). Drag horizontally in B with one finger about 100 px back and forth once per second. Release at the 10-second prompt and wait for the completed count to advance before starting the next drag. Each run resets the sample while the page counters remain cumulative.
3. Run `pnpm run bench:wechat baseline.jsonl candidate.jsonl` for each device. The script validates the environment, duration, callback completion and input continuity. It reports the median of three runs per metric and the candidate minus baseline delta. Check move counts and traces for comparable input.
4. `feedMs` sums move processing time including synchronous submission, measured with `Date.now()` in milliseconds. Short calls can read zero. `updatesPerSecond` counts offset `setData` calls during the drag. `callbackP95Ms` is the 95th percentile delay from submission to callback. Measure frame rate, dropped frames and memory separately with the same device profiler on both revisions.

Save raw records, screen recordings and profiler reports for [release review](release.md). Repeat backgrounding, re-entry and frame measurements separately for the mini game's Canvas and listeners.

### Collect and export three runs

The page shows the number of completed runs. Each drag must last 9 to 11 seconds. After release the page waits up to 3 seconds for offset callbacks. If backgrounding, cancellation, scrolling, an accidental tap or a timeout interrupts a run, follow the prompt to repeat that run. Completed runs remain available. The removal button is disabled during collection.

After three valid runs, either export action returns the same three JSON lines in chronological order, one run per line. You can export again.

- 复制 JSONL (copy JSONL) copies all three lines for pasting into a file or importing through standard input.
- 导出文件 (export file) creates `one-touch-<platform>-<timestamp>.jsonl` and opens the WeChat file sharing dialog. Select and confirm the recipient yourself. Use copy if you cancel or the client lacks file sharing. The temporary file is removed when sharing finishes.
- Runs live in component memory. Export before confirming 退出 (exit), removing the component or reopening the page. 复制记录 (copy record) remains available for single-run debugging.

### Import device records

Build the baseline and candidate separately. Use the current measurement page and build scripts for both while retaining the baseline library sources. Scan the preview code after each `pnpm run example:wechat` build. Export one file per platform and revision. Run the following from the candidate checkout with your actual paths.

```sh
pnpm run device:collect baseline ios-baseline.jsonl
pnpm run device:collect candidate ios-candidate.jsonl
pnpm run device:collect baseline android-baseline.jsonl
pnpm run device:collect candidate android-candidate.jsonl
```

Import infers the platform from the first line and checks all three lines. You can also specify it explicitly with `pnpm run device:collect ios baseline ios-baseline.jsonl`. Use `-` to read standard input. On macOS, when the clipboard contains only the three sample lines, run `pbpaste | pnpm run device:collect candidate -`. Each successful import refreshes the report. Simulator records are for debugging. Release checks require iOS and Android records.

| Fields                                                               | Validation                                                                                                                                                                             |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `platform`, `model`, `system`, `version`, `SDKVersion`, `pixelRatio` | All six runs per device share one environment. Use `ios` and `android` respectively                                                                                                    |
| `build`                                                              | The build script identifies package TypeScript sources, build configurations and WeChat example sources. Both platforms use one baseline and the candidate matches the current sources |
| `startedAt`, `elapsedMs`                                             | Unix milliseconds at touch start. Each series contains three ordered, non-overlapping runs lasting 9 to 11 seconds. All six start times are distinct                                   |
| `surface`, `distanceX`, `scrollTop`, `maxScroll`                     | Drag horizontally in B (`locked`). Total horizontal travel is positive and the list stays at the top                                                                                   |
| `start`, `end`, `move`, `updates`, `completed`                       | One start and end, movement and updates, all callbacks complete, no hide, cancellation, tap or hold                                                                                    |

Collection and import run locally. Import preserves existing files. To replace samples, archive the entire platform directory locally and import both series again. Use `bench:wechat` to inspect legacy records and recollect any missing fields. See [device release checks](release.md#device-reports-and-release-criteria).

## WXS comparison

Run `pnpm run example:wechat` and open the WXS comparison on the home page. The upper surface uses per-move `setData`. The lower one previews motion in WXS, forwards input via `callMethod` and commits once on end or cancel. Each owns a gesture instance. Compilation and dragging were checked in the simulator. In an automated trace with 60 moves the two paths made 61 and 1 calls to `setData` respectively and both moved 60 px. Cancellation restores the previous position. Record device, SDK, move count, duration and dropped frames on iOS and Android before adopting WXS.

## Kuaishou, Baidu and uni-app x

Run `pnpm run example:platforms`. Import `kuaishou` and `baidu` under `examples/platforms/dist/` into the respective developer tools and check the on-screen displacement during a drag. Both reuse `page.ts` and `createTouchHandlers`. Open `uni-app-x` in HBuilderX, configure an application ID and run on a device. The first page runs UTS recognition directly. Select WebView demo for the bridge example. Its native surface sends phase, timestamp and both contact lists with IDs and client coordinates to a local WebView displaying recognition results. Hide cancels input and unload destroys the session. Check contact replacement and reopening.

Check code generation for `pages/input.uts` and `pages/native.uts` independently. The full application still needs an HBuilderX build and a native run.

```sh
npm install --prefix .artifacts/uts @dcloudio/uts@3.0.0-alpha-5040220261229001
node examples/checkUts.ts
```

## Native UTS and WebGL

Create one `NativeGesture` from `pages/native.uts` per page and pass native events to `feed(phase, event)`. It handles tap (within 250 ms), hold (500 ms), pan (8 px) and swipe (30 px or more in 500 ms at 0.3 px/ms or faster). Two fingers report cumulative translation, scale and rotation. Contact changes reset the reference and a third finger cancels. Call `cancel()` on hide and `destroy()` on unload. Tests cover simulated traces and timers. Native runtime verification is pending.

Run `pnpm run example:h5` and open `/examples/h5/webgl.html`. Drag the triangle, pinch or rotate with two fingers and press Reset. The canvas uses device pixel ratio, maps input to scene coordinates and sends the cumulative matrix to the vertex shader. Browser tests read the center pixel or check the fallback when WebGL is unavailable.

Copy `transform.wxs` from the installed `@one-touch/miniprogram` package root next to the page. Include `<wxs module="motion" src="./transform.wxs" />` and bind all four touch phases to `motion.transform`. Initialize each node with `data-x`, `data-y`, `data-scale` and `data-rotation`. One finger translates. Two fingers move the center and scale and rotate about the element center. The page receives `id, x, y, scale, rotation, cancelled` in `commitTransform` (override with `data-commit`) on release, in pixels, scale factor and degrees. Cancellation or a third finger restores the starting transform. Remove the node with `wx:if` on hide and restore committed values on remount. See `examples/wechat/render.wxml`.

Use a distinct `data-id` on each WXS node. Set numeric `data-origin-x` and `data-origin-y` to its untransformed center in client pixels to keep the pinch focus fixed. Optional `data-min-x`, `data-max-x`, `data-min-y`, `data-max-y` constrain translation. Set positive `data-min-scale` and `data-max-scale` for zoom. To replace the transform externally, update the style and dataset together and increment `data-revision`. The next event discards the previous session. Normal lifts include final `changedTouches` coordinates.

For uni-app x copy `native.uts` from the root of `@one-touch/miniprogram`. Import `NativeGesture` and `NativeOptions` locally. Pass `new NativeOptions()` as the optional second constructor argument. Defaults are `tapDuration` 250 ms, `holdDelay` 500 ms, `panThreshold` 8 px, `swipeDistance` 30 px, `swipeDuration` 500 ms and `swipeVelocity` 0.3 px/ms. Use finite nonnegative values. Call `feed(phase, event)` with both touch lists, `cancel()` on hide and `destroy()` on unload.

The generated app copies the module to `pages/native.uts`. Native UTS reports a single terminal motion and cumulative translation, rotation and scale. Use the WebView preset for double taps, plugin arbitration, velocity vectors and matrices. The WebGL page selects the topmost triangle under the first contact. Empty space controls the current selection. Cancellation restores that object. Reset restores both. Context restoration recreates shaders and buffers from the retained transforms.

## Final contact geometry

TypeScript, native UTS and WXS measure the final coordinates before removing contacts. For a horizontal pair moving from (0, 10) to (0, 30) on lift, the center moves 10 px and the scale reaches 3. If either separation is below 0.000001 input units, that step contributes translation only. Compare raw values with WXS bounds and focal correction disabled. WXS commits the constrained view, UTS reports cumulative motion and TypeScript also exposes the matrix. For one finger, compare UTS release displacement with TypeScript movement.

## Workspace verification after v0.0.1

Chromium CDP touch input verifies vertical page movement, browser viewport zoom and horizontal actions. Chromium, Firefox and WebKit synthetic events verify rollback. Component tests cover React Strict Mode and Vue remounts. Taro and uni-app builds, simulator runs and physical host checks are tracked separately. The [npm release v0.0.1](https://www.npmjs.com/package/one-touch/v/0.0.1) predates these input and binding fixes. Use the workspace build for trials. The WeChat replay results for iOS and Android are archived for build `ae8f71f`.

## CommonJS consumers {#commonjs}

Workspace archives publish ESM. CommonJS scripts on Node.js 22.24.0, 24.24.0 and 26.15.1 loaded the root entry, `one-touch/miniprogram` and `one-touch/devtools` using `require()`. Disabling synchronous ESM loading with `--no-experimental-require-module` produced `ERR_REQUIRE_ESM` for the root entry. Hosts with dynamic import support can use `const { createGesture } = await import('one-touch')` inside an async initializer.

Run `pnpm run test:packages --disableConsoleIntercept` to repeat the offline installation and loading checks on your Node.js version. Mini program builds and simulator runs are tracked separately. Alipay, Douyin, Kuaishou and Baidu tests run generated JavaScript in a Node.js VM and check template event names, instance isolation, hide, cancellation, re-entry and unload. The uni-app x WebView replay checks that pan frames display cumulative displacement and cancellation restores the phase and center. Runs in Kuaishou and Baidu developer tools and the native uni-app x runtime are pending.

## ArkUI, Phaser and Cocos Creator {#engine-input}

Each example uses an existing session with independent contacts per surface. Run `pnpm run build` and `node examples/buildPlatforms.ts` to populate `examples/platforms/dist/`. Run `pnpm run test:unit --run examples/platforms` for event mapping, cancellation and teardown.

### HarmonyOS ArkUI

Copy `Index.ets`, `input.ets`, `gesture.js` and `gesture.d.ts` together from the generated `arkui/` directory into the ArkUI pages directory and register the page. [onTouch](https://gitee.com/openharmony/docs/blob/master/en/application-dev/reference/apis-arkui/arkui-ts/ts-universal-events-touch.md) provides component-local coordinates in vp. The page maps named phases and copies only contact IDs and coordinates. The bridge converts nanoseconds to milliseconds and excludes lifted IDs from active contacts while retaining their release positions. Page hide cancels the session and component removal destroys it. Automated checks execute the type-stripped mapping function and bundled JavaScript. ArkTS page compilation remains pending.

### Phaser

Subscribe through the [Scene input plugin](https://docs.phaser.io/api-documentation/3.88.2/namespace/input-events). The example uses game coordinates `x/y` and tracks pointer IDs. Configure `input.activePointers` for multiple touches. A release outside the canvas ends a contact. `wasCanceled`, pause, sleep and blur cancel the session. Scene shutdown and destruction detach the listeners. For early removal call `binding.dispose()` before `gesture.destroy()`.

Copy `dist/phaser.js` from Phaser 3.90.0 next to the generated `phaser.html` and serve the directory over local HTTP. Drag the disk, pinch and cancel a touch to check displacement, scaling and rollback. The page imports `createGesture` and `bindPhaserScene` from `engines.js`.

For automated checks, place the same file at `examples/h5/public/engines.local/phaser.js` and run `pnpm run test:e2e -g Phaser`. All three browsers check dragging and cancellation on blur. Chromium CDP also checks pinch and touch cancellation.

### Cocos Creator

Copy `examples/platforms/engines.ts` into a TypeScript project resolving `one-touch`, or use the generated `engines.js`. Bind a [UI node](https://docs.cocos.com/creator/3.8/manual/en/engine/event/event-node.html) with a `UITransform`. Read the current `event.touch` ID and `getUILocation()` to exclude contacts from other nodes. This full-screen example converts a bottom-left origin to positive Y down. Use `mapPoint` to account for viewport offsets.

```ts
import { Node, view } from 'cc'
import { bindCocosNode, createGesture } from './engines'

export function mountInput(node: Node) {
  const gesture = createGesture({
    onPan: event => console.log(event.movement),
  })
  const binding = bindCocosNode(
    node,
    Node.EventType,
    gesture,
    () => view.getVisibleSize().height,
  )
  return () => {
    binding.dispose()
    gesture.destroy()
  }
}
```

Save the result of `mountInput(this.node)` in `onEnable` and call it in `onDisable`. Rebind when the component becomes active again.

## Douyin Mini Game and renderer examples

Run `pnpm run example:platforms` and import `examples/platforms/dist/douyin-game` as a game in Douyin DevTools. The entry uses global listeners including [tt.onTouchStart](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/api/javascript-api/foundation/system/click-event/tt-on-touch-start). Tap, hold or drag to see feedback on the canvas. Hiding removes touch listeners. On resume the game reuses the canvas, reads the new dimensions and pixel ratio, and reinstalls listeners. A simulated host checks pixel ratio mapping and repeated shows. DevTools and device tests are pending.

In `examples/vanilla/renderers.ts`, call `mountPixiDrag(app.view, app.screen, sprite, render)` for parent-local dragging with cancellation rollback. Call `mountThreeControls(renderer.domElement, mesh, camera, render)` for object rotation and pinch zoom. Keep rendering in the host and call the returned cleanup on unmount. Cancellation restores the initial rotation or camera projection for that gesture.

Save the PixiJS 6.5.10 browser build as `examples/h5/public/engines.local/pixi.js`. Copy `build/three.module.js` and `build/three.core.js` from Three.js 0.188.0 into the same directory. Run `pnpm run example:h5` and open `/examples/h5/renderers.html`. Run `pnpm run test:e2e renderers.spec.ts` for both input modes. Tests skip engines whose entry files are absent.

## React Native

The opt-in `createLongPressZoom` and `createMultiFingerTransform` recognizers are implemented. [React Native](../packages/react-native.md) passed simulated touch and React lifecycle tests. Scroll conflicts and interruption on iOS and Android devices remain open.
