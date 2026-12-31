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

[Playwright driver, coordinates and timing](https://one-touch.ntnyq.dev/packages/test-utils) · [Browser test notes](https://one-touch.ntnyq.dev/develop/monorepo#browser-tests)
