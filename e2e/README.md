# Browser end-to-end tests

English · [简体中文](README.zh-CN.md)

Run these commands from the repository root. Install the browser binaries before the first run and after upgrading Playwright.

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium firefox webkit
pnpm run test:e2e
```

`pnpm run test:e2e` builds the packages and VitePress pages in a temporary workspace. The server uses a free port on `127.0.0.1` to serve the H5 example and the build output. Run `pnpm run test:e2e --ui` for interactive debugging. For failed tests, look in `.artifacts/playwright/` under the workspace printed at startup for Playwright traces.

Run `pnpm run test:e2e e2e/webview.spec.ts` for the WeChat WebView page. Standalone runs use the workspace build. The full `pnpm run test` uses the page built from packed packages. Browsers check synthetic pen events, holds, context menu handling and horizontal drags. Chromium CDP also checks vertical scrolling. Verify the system menu and a physical stylus in WeChat on a device.

| Project                                                       | Input method                                                                                 | Coverage                                                                                                                    |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `chromium-synthetic`, `firefox-synthetic`, `webkit-synthetic` | Dispatch synthetic events directly to the target element                                     | Coordinates, single taps, double taps, long presses, multi-touch gestures, cancellation, page lifecycle and component state |
| `chromium-cdp`                                                | Send touch input to a touch-enabled Chromium page through the Chrome DevTools Protocol (CDP) | The same interactions, plus pointer capture, native scrolling and touch-action behavior                                     |

```sh
pnpm run test:e2e --project=chromium-cdp
pnpm run test:e2e --project=webkit-synthetic
pnpm run test:e2e --repeat-each=2
```

## Playground accessibility

Run `pnpm run test:e2e playgroundAccessibility.spec.ts` to scan the Playground with axe-core and check roles, descriptions, focusable actions and status messages with Playwright. The scans cover English in light mode and Chinese in dark mode, including expanded controls and invalid recordings. For speech timing, use a screen reader to check repeated zooming, frame navigation and deletion followed by undo.

### Safari and VoiceOver regression checks

Open the Chinese Playground in Safari with VoiceOver and its caption panel enabled. Use Tab to move keyboard focus and Control + Option + Space to activate buttons.

1. Refocus the preview after zooming and check the image name, scale and offsets. Move to the second slide and refocus the carousel. Check for “落日灯塔” and “2 / 3”.
2. In “滑动删除”, delete the first item and undo the deletion. Listen for instructions when selecting the scene. Focus should move to the next item after deletion and return to the restored item after undo.
3. Press Enter in the empty “录制 JSON” field to load the sample. Move the slider to frame 4. Use Tab and Shift + Tab to focus both adjacent buttons. Check that the slider and both buttons announce “4 / 6” and “120 ms”. If a button announces a stale frame, check that its `aria-describedby` reference changes with the frame.

## Writing tests

Import `test` and `expect` from `./fixtures.ts`. Call `await createGestureDriver(locator)` to get a driver for the current project. The fixture destroys the driver after the test. Await each action before starting the next. Use one driver at a time because CDP input shares touch state across drivers on the same page.

[Playwright driver, coordinates and timing](https://one-touch.ntnyq.dev/packages/test-utils) · [Browser test notes](https://one-touch.ntnyq.dev/develop/monorepo#browser-tests)
