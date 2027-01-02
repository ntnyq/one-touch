<p align="center"><img src="docs/public/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">OneTouch</h1>

<p align="center">Type-safe multi-touch gestures for the web and mini programs.</p>

<p align="center">
  <a href="https://github.com/ntnyq/one-touch/actions"><img src="https://github.com/ntnyq/one-touch/workflows/CI/badge.svg" alt="CI"></a>
  <a href="https://www.npmjs.com/package/one-touch"><img src="https://img.shields.io/npm/v/one-touch.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/one-touch"><img src="https://img.shields.io/npm/dy/one-touch.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/guide/playground">Playground</a>
</p>

## Features

- Recognize taps, holds, drags, swipes, pinches and rotations with typed callbacks.
- Combine recognizers with priority, race, sequence or simultaneous rules.
- Share gesture logic across browsers, mini programs and mini games.
- Bind gestures in React, React Native, Vue, Angular, SolidJS and Svelte.
- Record input on a device and replay it in automated tests.

## Installation

```sh
pnpm add one-touch
```

## Usage

Call `mount(element)` to display horizontal drag distance. The browser handles vertical scrolling. Call the returned function on unmount.

```ts
import { createGesture } from 'one-touch'
import { bindGesture } from 'one-touch/dom'

export function mount(surface: HTMLElement) {
  const gesture = createGesture({
    pan: { axis: 'x' },
    onPan: ({ movement }) => {
      surface.textContent = `Δx = ${movement.x}px`
    },
  })
  const unbind = bindGesture(surface, gesture, { touchAction: 'pan-y' })
  return () => {
    try {
      unbind()
    } finally {
      gesture.destroy()
    }
  }
}
```

## Packages

| Package                                                                                              | Purpose                                                                       |
| ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| [`one-touch`](https://one-touch.ntnyq.dev/packages/one-touch)                                        | Preset gestures and framework entry points                                    |
| [`@one-touch/core`](https://one-touch.ntnyq.dev/packages/core)                                       | Track contacts and compute gesture frames without recognizers.                |
| [`@one-touch/math`](https://one-touch.ntnyq.dev/packages/math)                                       | Calculate distances, angles, centers and affine transforms.                   |
| [`@one-touch/manager`](https://one-touch.ntnyq.dev/packages/manager)                                 | Register recognizers and coordinate competing gestures.                       |
| [`@one-touch/plugin`](https://one-touch.ntnyq.dev/packages/plugin)                                   | Define custom gesture plugins and recognizers.                                |
| [`@one-touch/recognizers`](https://one-touch.ntnyq.dev/packages/recognizers)                         | Use preset gestures or select individual recognizers.                         |
| [`@one-touch/interactions`](https://one-touch.ntnyq.dev/packages/interactions)                       | Resizing, edge velocity and drop targets.                                     |
| [`@one-touch/animation`](https://one-touch.ntnyq.dev/packages/animation)                             | Schedule motion samples and control playback.                                 |
| [`@one-touch/constraints`](https://one-touch.ntnyq.dev/packages/constraints)                         | Combine position, size and snapping constraints.                              |
| [`@one-touch/accessibility`](https://one-touch.ntnyq.dev/packages/accessibility)                     | Keyboard editing, focus, announcements and reduced motion.                    |
| [`@one-touch/scroll`](https://one-touch.ntnyq.dev/packages/scroll)                                   | Distribute nested scroll deltas and inertia.                                  |
| [`@one-touch/ink`](https://one-touch.ntnyq.dev/packages/ink)                                         | Generate, hit-test and replay pressure-sensitive strokes.                     |
| [`@one-touch/spatial`](https://one-touch.ntnyq.dev/packages/spatial)                                 | Query rectangles by point, area or distance.                                  |
| [`@one-touch/path`](https://one-touch.ntnyq.dev/packages/path)                                       | Measure, sample and filter a polyline in local coordinates.                   |
| [`@one-touch/presets`](https://one-touch.ntnyq.dev/packages/presets)                                 | Image, carousel, canvas, drawer, sorting, split pane, board and crop presets. |
| [`@one-touch/physics`](https://one-touch.ntnyq.dev/packages/physics)                                 | Model inertia, spring motion and snapping after release.                      |
| [`@one-touch/dom`](https://one-touch.ntnyq.dev/packages/dom)                                         | Bind gestures to DOM elements and control native scrolling.                   |
| [`@one-touch/miniprogram`](https://one-touch.ntnyq.dev/packages/miniprogram)                         | Handle touch events in mini programs and mini games.                          |
| [`@one-touch/wechat`](https://one-touch.ntnyq.dev/packages/wechat)                                   | Native WeChat components, Behavior and WXS transforms.                        |
| [`@one-touch/bindings`](https://one-touch.ntnyq.dev/packages/bindings)                               | Share gesture lifecycle logic across framework adapters.                      |
| [`@one-touch/react`](https://one-touch.ntnyq.dev/packages/react)                                     | Manage gesture sessions in React components with Hooks.                       |
| [`@one-touch/react-native`](https://one-touch.ntnyq.dev/packages/react-native)                       | Handle multi-touch gestures in React Native views.                            |
| [`@one-touch/react-native-reanimated`](https://one-touch.ntnyq.dev/packages/react-native-reanimated) | Pan, pinch and rotate on the React Native UI thread.                          |
| [`@one-touch/vue`](https://one-touch.ntnyq.dev/packages/vue)                                         | Bind gestures in Vue with composables or a directive.                         |
| [`@one-touch/angular`](https://one-touch.ntnyq.dev/packages/angular)                                 | Bind gestures to Angular elements with reactive options.                      |
| [`@one-touch/solid`](https://one-touch.ntnyq.dev/packages/solid)                                     | Bind gestures to SolidJS elements with reactive options.                      |
| [`@one-touch/svelte`](https://one-touch.ntnyq.dev/packages/svelte)                                   | Bind gestures to Svelte elements with actions.                                |
| [`@one-touch/devtools`](https://one-touch.ntnyq.dev/packages/devtools)                               | Record, replay, debug and profile gesture sessions.                           |
| [`@one-touch/create`](https://one-touch.ntnyq.dev/packages/create)                                   | Create a OneTouch plugin project with TypeScript and Vitest.                  |
| [`@one-touch/test-utils`](https://one-touch.ntnyq.dev/packages/test-utils)                           | Simulate touch input in unit and browser tests.                               |

[Quick start](https://one-touch.ntnyq.dev/guide/quick-start) · [API reference](https://one-touch.ntnyq.dev/guide/api) · [Agent skill](https://one-touch.ntnyq.dev/guide/quick-start#agent-skill)

## Platform support

| Platform or framework                                                                                                                                                                                                                                                                                                                                                                                                                                         | Verification                                                                                       |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| [Mobile web](https://one-touch.ntnyq.dev/packages/dom), [Desktop web](https://one-touch.ntnyq.dev/packages/dom)                                                                                                                                                                                                                                                                                                                                               | Browser tests in Chromium, Firefox and WebKit.                                                     |
| [React](https://one-touch.ntnyq.dev/packages/react), [Vue](https://one-touch.ntnyq.dev/packages/vue), [Angular](https://one-touch.ntnyq.dev/packages/angular), [SolidJS](https://one-touch.ntnyq.dev/packages/solid), [Svelte](https://one-touch.ntnyq.dev/packages/svelte)                                                                                                                                                                                   | Automated binding and lifecycle tests.                                                             |
| [React Native](https://one-touch.ntnyq.dev/packages/react-native)                                                                                                                                                                                                                                                                                                                                                                                             | Simulated input tested. Scroll conflicts and interruptions on iOS and Android devices remain open. |
| [React Native Reanimated](https://one-touch.ntnyq.dev/packages/react-native-reanimated)                                                                                                                                                                                                                                                                                                                                                                       | Worklet serialization and Hermes exports verified. Device tests pending.                           |
| [WeChat mini program](https://one-touch.ntnyq.dev/packages/miniprogram#native-wechat), [WeChat mini game](https://one-touch.ntnyq.dev/develop/compatibility#wechat-mini-games), [Taro React](https://one-touch.ntnyq.dev/packages/miniprogram#taro-react), [Taro Vue](https://one-touch.ntnyq.dev/packages/miniprogram#taro-vue), [uni-app Vue 3](https://one-touch.ntnyq.dev/packages/miniprogram#uni-app-vue-3)                                             | WeChat DevTools simulator tests.                                                                   |
| [WeChat components](https://one-touch.ntnyq.dev/packages/wechat)                                                                                                                                                                                                                                                                                                                                                                                              | Component tests and WXS compilation.                                                               |
| [Alipay mini program](https://one-touch.ntnyq.dev/develop/compatibility#alipay-axml), [Douyin mini program](https://one-touch.ntnyq.dev/develop/compatibility#douyin-ttml), [Mpx](https://one-touch.ntnyq.dev/develop/compatibility#mpx), [Kuaishou mini program](https://one-touch.ntnyq.dev/develop/compatibility#kuaishou-baidu-and-uni-app-x), [Baidu Smart Mini Program](https://one-touch.ntnyq.dev/develop/compatibility#kuaishou-baidu-and-uni-app-x) | Template bindings and simulated input tested. Host verification pending.                           |
| [Douyin mini game](https://one-touch.ntnyq.dev/develop/compatibility#douyin-mini-game-and-renderer-examples)                                                                                                                                                                                                                                                                                                                                                  | Simulated touch input tested. DevTools and device runs pending.                                    |
| [uni-app x](https://one-touch.ntnyq.dev/packages/miniprogram#uts)                                                                                                                                                                                                                                                                                                                                                                                             | WebView input and UTS code generation tested. Native runs pending.                                 |
| [Canvas, WebGL](https://one-touch.ntnyq.dev/develop/compatibility#canvas-and-webgl)                                                                                                                                                                                                                                                                                                                                                                           | Canvas 2D in the WeChat simulator and WebGL in browsers.                                           |
| [HarmonyOS ArkUI](https://one-touch.ntnyq.dev/develop/compatibility#engine-input)                                                                                                                                                                                                                                                                                                                                                                             | Event mapping and JS bridge tested. Native compilation and device checks pending.                  |
| [Phaser](https://one-touch.ntnyq.dev/develop/compatibility#engine-input)                                                                                                                                                                                                                                                                                                                                                                                      | 3.90.0 passed drag, pinch and cancellation checks in Chromium.                                     |
| [Cocos Creator](https://one-touch.ntnyq.dev/develop/compatibility#engine-input)                                                                                                                                                                                                                                                                                                                                                                               | 3.8.8 types and simulated nodes tested. Editor and device checks pending.                          |
| [PixiJS](https://one-touch.ntnyq.dev/develop/compatibility#douyin-mini-game-and-renderer-examples), [Three.js](https://one-touch.ntnyq.dev/develop/compatibility#douyin-mini-game-and-renderer-examples)                                                                                                                                                                                                                                                      | Examples tested with mock objects. Renderer verification pending.                                  |

See the [compatibility matrix](https://one-touch.ntnyq.dev/develop/compatibility) for versions and reproduction steps.

## Development

Run from the repository root. Install the browsers before the first test run.

```sh
pnpm install
pnpm exec playwright install chromium firefox webkit
pnpm run format:check
pnpm run lint
pnpm run typecheck
pnpm run test
pnpm run example
pnpm run docs:dev
pnpm run docs:build
```

[Repository structure](https://one-touch.ntnyq.dev/develop/monorepo) · [Benchmarks](https://one-touch.ntnyq.dev/develop/benchmarks) · [Roadmap](https://one-touch.ntnyq.dev/develop/roadmap) · [Release checks](https://one-touch.ntnyq.dev/develop/release)

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
