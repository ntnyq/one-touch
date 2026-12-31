# Platform compatibility

Tests ran on an Apple M5 Pro with macOS 27.2.1 on arm64. Browser checks used headless Playwright. Component tests used Node.js 26.15.1 and Vitest 5.1.2. Declaration versions and runtime versions are listed separately.

The React CI matrix checks types, hooks, server rendering and integration examples against React 18 and 19. The workspace uses the `react19` catalog by default. The Taro React example stays on `react18` in both jobs.

| Platform            | Environment or dependency                                        | Verification                                                                                              |
| ------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Mobile web          | Chromium 161.0.8219.4, Firefox 162.0.1, WebKit 27.2              | Tap, drag and pagehide cleanup. Chromium CDP also checks native scrolling, cancellation and viewport zoom |
| Vue and React       | Vue 3.5.48, React 19.3.1, happy-dom 20.14.6                      | Component updates, mapping and unmount                                                                    |
| WeChat mini program | DevTools 2.02.2612020, SDK 3.18.3, miniprogram-api-typings 4.1.3 | Simulator compile, tap, hold, scrolling and relaunch. Injected contact replacement and hide               |
| WeChat mini game    | DevTools 2.02.2612020, SDK 3.18.3, minigame-api-typings 3.8.24   | Canvas 2D tap, drag and hold in the simulator. Automated cleanup checks                                   |
| Taro React          | Taro 4.3.3, Vite 4.5.14, React 18.3.1                            | weapp build, JSX type check, tap, hold and relaunch in WeChat DevTools                                    |
| Taro Vue            | Taro 4.3.3, Vite 4.5.14, Vue 3.5.48                              | weapp build, tap, hold and relaunch in WeChat DevTools                                                    |
| uni-app Vue 3       | uni-app 5.39, Vite 5.2.8, Vue 3.4.21                             | mp-weixin build, tap, hold and relaunch in WeChat DevTools                                                |
| Alipay, Douyin, Mpx | Host and framework versions pending                              | Template event names, synthetic contact reordering, partial lift, hide and remount                        |
| Canvas, WebGL       | WeChat mini game Canvas 2D, affine matrices                      | Simulator drawing, offset, pixel ratio, rotation, skew and inversion. WebGL triangle and reset tests      |
| Kuaishou, Baidu     | KSML, SWAN                                                       | Bundling, template bindings, contact replacement, hide and unload tested. Host runs pending               |
| uni-app x           | UTS 3.0.0-alpha-5040220261229001                                 | Kotlin and Swift generation for the contact module and WebView input tested. Native runs pending          |

Run `pnpm run example:h5` from the repository root and open the Vite URL ending in `/examples/h5/`. Tap inside the surface to read coordinates relative to its top left. See [benchmarks](benchmarks.md) for timing and coverage.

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

| Environment             | Scroll conflicts      | OS backgrounding                    | Component removal and remount                                           | Performance                        |
| ----------------------- | --------------------- | ----------------------------------- | ----------------------------------------------------------------------- | ---------------------------------- |
| WeChat on iOS           | Pending               | Pending                             | Pending                                                                 | Awaiting samples                   |
| WeChat on Android       | Pending               | Pending                             | Pending                                                                 | Awaiting samples                   |
| WeChat simulator 3.18.3 | Both bindings checked | Hide callback tested in a mock host | Removed while pressed, one tap after remount increased the count by one | Offset and callback counts checked |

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

Run `pnpm run example:platforms`. Import `kuaishou` and `baidu` under `examples/platforms/dist/` into the respective developer tools and check console movement during a drag. Both reuse `page.ts` and `createTouchHandlers`. Open `uni-app-x` in HBuilderX, configure an application ID and run on a device. The first page runs UTS recognition directly. Select WebView demo for the bridge example. Its native surface sends phase, timestamp and both contact lists with IDs and client coordinates to a local WebView displaying recognition results. Hide cancels input and unload destroys the session. Check contact replacement and reopening.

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

Chromium CDP touch input verifies vertical page movement, browser viewport zoom and horizontal actions. Chromium, Firefox and WebKit synthetic events verify rollback. Component tests cover React Strict Mode and Vue remounts. Taro and uni-app builds, simulator runs and physical host checks are tracked separately. The [npm release v0.0.1](https://www.npmjs.com/package/one-touch/v/0.0.1) predates these input and binding fixes. Use the workspace build for trials. WeChat device checks on iOS and Android are pending.

## CommonJS consumers {#commonjs}

Workspace archives publish ESM. CommonJS scripts on Node.js 22.24.0, 24.24.0 and 26.15.1 loaded the root entry, `one-touch/miniprogram` and `one-touch/devtools` using `require()`. Disabling synchronous ESM loading with `--no-experimental-require-module` produced `ERR_REQUIRE_ESM` for the root entry. Hosts with dynamic import support can use `const { createGesture } = await import('one-touch')` inside an async initializer.

Run `pnpm run test:packages --disableConsoleIntercept` to repeat the offline installation and loading checks on your Node.js version. Mini program builds and simulator runs are tracked separately. Kuaishou and Baidu tests run generated JavaScript in a Node.js VM and check template event names, instance isolation, hide, cancellation, re-entry and unload. The uni-app x WebView replay checks that pan frames display cumulative displacement and cancellation restores the phase and center. Runs in Kuaishou and Baidu developer tools and the native uni-app x runtime are pending.
