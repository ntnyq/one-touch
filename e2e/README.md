# Browser end-to-end tests

English · [简体中文](README.zh-CN.md)

Run these commands from the repository root. Install the browser binaries before the first run and after upgrading Playwright.

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium firefox webkit
pnpm run test:e2e
```

`pnpm run test:e2e` builds the packages and VitePress pages in a temporary workspace. The server uses a free port on `127.0.0.1` to serve the H5 example and the build output. Run `pnpm run test:e2e --ui` for interactive debugging. For failed tests, look in `.artifacts/playwright/` under the workspace printed at startup for Playwright traces.

| Project                                                       | Input method                                                                                 | Coverage                                                                                                                    |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `chromium-synthetic`, `firefox-synthetic`, `webkit-synthetic` | Dispatch synthetic events directly to the target element                                     | Coordinates, single taps, double taps, long presses, multi-touch gestures, cancellation, page lifecycle and component state |
| `chromium-cdp`                                                | Send touch input to a touch-enabled Chromium page through the Chrome DevTools Protocol (CDP) | The same interactions, plus pointer capture, native scrolling and touch-action behavior                                     |

```sh
pnpm run test:e2e --project=chromium-cdp
pnpm run test:e2e --project=webkit-synthetic
pnpm run test:e2e --repeat-each=2
```

## Writing tests

Import `test` and `expect` from `./fixtures.ts`. Call `await drive(locator)` to get a driver for the current project. The fixture destroys the driver after the test. Await each action before starting the next. Use one driver at a time because CDP input shares touch state across drivers on the same page.

- The driver uses `@one-touch/test-utils` to generate input frames and gesture paths. By default, coordinates are in CSS pixels relative to the element's top-left corner at the first touch. To use the main frame's viewport coordinates, call `createPlaywrightDriver` directly with `coordinates: 'viewport'` and destroy the driver yourself. The current tests cover only the main document.
- `advance(ms)` waits in real time. Synthetic events use logical timestamps from the gesture path. The browser assigns timestamps to CDP events. Page timers run normally in both modes. Use unit tests for timing thresholds that require millisecond precision.
- Synthetic events reach the target element directly and do not trigger native scrolling. With CDP, the browser determines the target from the coordinates and assigns pointer IDs. When some fingers lift, send Chromium the contacts that just lifted. When the last finger lifts, send an empty list. Verify this behavior after browser upgrades.
- Replacing a DOM node interrupts an active gesture. A synthetic `pagehide` event tests the page's event handler. Verify touch input on physical devices and browser back/forward cache behavior separately.

The tests use the public driver entry point `@one-touch/test-utils/playwright`. The `./fixtures.ts` module is for this repository's tests only. Playwright is a development dependency of the workspace root only.
