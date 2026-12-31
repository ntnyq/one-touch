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
- Bind components with React Hooks, Vue composables or a Vue directive.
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

| Package                                                                      | Purpose                                                        |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------- |
| [`one-touch`](https://one-touch.ntnyq.dev/packages/one-touch)                | Preset gestures and framework entry points                     |
| [`@one-touch/core`](https://one-touch.ntnyq.dev/packages/core)               | Track contacts and compute gesture frames without recognizers. |
| [`@one-touch/math`](https://one-touch.ntnyq.dev/packages/math)               | Calculate distances, angles, centers and affine transforms.    |
| [`@one-touch/manager`](https://one-touch.ntnyq.dev/packages/manager)         | Register recognizers and coordinate competing gestures.        |
| [`@one-touch/plugin`](https://one-touch.ntnyq.dev/packages/plugin)           | Define custom gesture plugins and recognizers.                 |
| [`@one-touch/recognizers`](https://one-touch.ntnyq.dev/packages/recognizers) | Use preset gestures or select individual recognizers.          |
| [`@one-touch/physics`](https://one-touch.ntnyq.dev/packages/physics)         | Model inertia, spring motion and snapping after release.       |
| [`@one-touch/dom`](https://one-touch.ntnyq.dev/packages/dom)                 | Bind gestures to DOM elements and control native scrolling.    |
| [`@one-touch/miniprogram`](https://one-touch.ntnyq.dev/packages/miniprogram) | Handle touch events in mini programs and mini games.           |
| [`@one-touch/bindings`](https://one-touch.ntnyq.dev/packages/bindings)       | Share gesture lifecycle logic across framework adapters.       |
| [`@one-touch/react`](https://one-touch.ntnyq.dev/packages/react)             | Manage gesture sessions in React components with Hooks.        |
| [`@one-touch/vue`](https://one-touch.ntnyq.dev/packages/vue)                 | Bind gestures in Vue with composables or a directive.          |
| [`@one-touch/devtools`](https://one-touch.ntnyq.dev/packages/devtools)       | Record, replay and inspect gesture sessions.                   |
| [`@one-touch/test-utils`](https://one-touch.ntnyq.dev/packages/test-utils)   | Simulate touch input in unit and browser tests.                |

[Quick start](https://one-touch.ntnyq.dev/guide/quick-start) · [API reference](https://one-touch.ntnyq.dev/guide/api) · [Compatibility](https://one-touch.ntnyq.dev/develop/compatibility) · [Agent skill](https://one-touch.ntnyq.dev/guide/quick-start#agent-skill)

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
