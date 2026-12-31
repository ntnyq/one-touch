<p align="center"><img src="docs/public/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">OneTouch</h1>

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
  <a href="https://one-touch.ntnyq.dev/packages/one-touch">API and examples</a>
</p>

Type-safe, composable multi-touch gestures for the web and mini programs. Recognize taps, pans, swipes, pinches, and rotations, or build custom gestures with extensible recognizers. Includes React hooks and Vue composables.

Bind an H5 element with [bindGesture](https://one-touch.ntnyq.dev/packages/dom). For WeChat, Taro React, Taro Vue and uni-app Vue 3, forward component events with [createTouchHandlers](https://one-touch.ntnyq.dev/packages/miniprogram). Use one binding per surface.

Use [gesture composition](https://one-touch.ntnyq.dev/guide/composition) to run recognizers simultaneously, set priorities for mutually exclusive gestures, race recognizers or run them in sequence. Add custom gestures with `defineRecognizer`.

Use `useGesture` in [Vue](https://one-touch.ntnyq.dev/packages/vue) or [React](https://one-touch.ntnyq.dev/packages/react) to manage sessions and clean up automatically on unmount. Bind an element ref in the browser or use `handlers` in mini programs.

Try image preview, carousel, bottom drawer and swipe to delete in the [Playground](https://one-touch.ntnyq.dev/guide/playground) with touch, mouse or buttons.

```sh
pnpm add one-touch
```

Create one session per interaction area. This example logs the position (20, 40) and a duration of 80 ms on release.

```ts
import { createGesture, normalizeTouch } from 'one-touch'

const gesture = createGesture({
  onTap(frame) {
    console.log(frame.center, frame.duration)
  },
  onPan({ delta }) {
    console.log(delta.x, delta.y)
  },
})

const point = { identifier: 1, clientX: 20, clientY: 40 }
gesture.feed(
  normalizeTouch('start', {
    timeStamp: 0,
    touches: [point],
    changedTouches: [point],
  }),
)
gesture.feed(
  normalizeTouch('end', {
    timeStamp: 80,
    touches: [],
    changedTouches: [point],
  }),
)
gesture.destroy()
```

[Platform compatibility and examples](docs/develop/compatibility.md) · [Benchmarks and coverage](docs/develop/benchmarks.md)

Run `pnpm run example:hosts` from the repository root to build the Taro React, Taro Vue and uni-app Vue 3 examples for WeChat. Follow the compatibility guide to configure a test AppID and WeChat DevTools, then run `pnpm run test:simulator` to check taps, long presses and page relaunches.

## Select recognizers for a swipe row

The default `createGesture` installs the preset. Use `createManager` with explicit factories to reduce the bundle. Runtime `disable()` keeps the code. With a 9 px move before release, the default 8 px Pan suppresses Tap even if only Tap has a listener. Tap alone accepts up to 10 px. With the same displacement reported only at release, both configurations emit Tap.

The row reveals an 88 px action when dragged past halfway. Commit only on release, roll back on cancel and require an explicit button press to delete.

```ts
import { bindGesture } from 'one-touch/dom'
import { createManager } from 'one-touch/manager'
import { createTouchHandlers } from 'one-touch/miniprogram'
import { createPan } from 'one-touch/recognizers'

export function createRow(render: (x: number) => void) {
  let saved = 0
  const offset = (x: number) => Math.max(-88, Math.min(0, saved + x))
  return createManager({
    plugins: [createPan({ axis: 'x', shouldLockAxis: true })],
    onPan: ({ movement }) => render(offset(movement.x)),
    onPanEnd({ movement }) {
      saved = offset(movement.x) < -44 ? -88 : 0
      render(saved)
    },
    onPanCancel: () => render(saved),
  })
}

export function mountRow(surface: HTMLElement) {
  const row = createRow(x => {
    surface.style.transform = `translateX(${x}px)`
  })
  const unbind = bindGesture(surface, row, { touchAction: 'pan-y pinch-zoom' })
  return () => {
    unbind()
    row.destroy()
  }
}

export function setupWeChatRow(render: (x: number) => void) {
  const row = createRow(render)
  return {
    handlers: createTouchHandlers(row),
    hide: row.cancel,
    unload: row.destroy,
  }
}
```

Use one instance per row. On WeChat, render with `setData`, forward start, move, end and cancel to the matching handlers, and call `hide` and `unload` on page lifecycle changes. Choose `bindtouchmove` for propagation or `catchtouchmove` to intercept, then test the scroll container on the host.

Keep CSS defaults on buttons. For a vertical drawer inside a horizontal scroller try `pan-x pinch-zoom`. Reserve `none` for custom zoom areas and provide zoom buttons. For frame-only input use `import { createSession } from 'one-touch/core'`.

React and Vue expose `usePluginGesture` alongside `useGesture`. Pass a stable `plugins` tuple to install exactly those recognizers. `PluginGestureOptions` infers callbacks and rule names from the tuple. Tap alone accepts a 9 px move by default. Adding Pan can suppress the same tap.

The [npm release v0.0.1](https://www.npmjs.com/package/one-touch/v/0.0.1) predates these input and binding fixes. Use the workspace build for trials. WeChat device checks on iOS and Android are pending.

## Agent skill

Run this command from the root of the [OneTouch source repository](https://github.com/ntnyq/one-touch) to install the [one-touch](skills/one-touch/SKILL.md) skill.

```sh
pnpm dlx skills add ./skills/one-touch
```

Add `-g` to make the skill available across projects. In Codex, try “`$one-touch` Choose a binding for this project, add horizontal dragging to this React component, preserve vertical page scrolling, and clean up on unmount.”

## Workspace

Use `one-touch/core` for raw sessions, `one-touch/math` for geometry and `one-touch/recognizers` for the built-in gesture factory.

Each library is published separately. For example, run `pnpm add @one-touch/math` and import geometry functions from `@one-touch/math`.

- [math](packages/engine/math/README.md) — Point geometry
- [core](packages/engine/core/README.md) — Contact tracking and sessions
- [manager](packages/engine/manager/README.md) — Plugin registration, subscriptions and composition
- [plugin](packages/engine/plugin/README.md) — Plugin definitions and extension types
- [recognizers](packages/engine/recognizers/README.md) — Single-contact and multi-touch gestures
- [dom](packages/platforms/dom/README.md) — bindGesture, pointer capture, scrolling policy and cleanup
- [miniprogram](packages/platforms/miniprogram/README.md) — `createTouchHandlers` for component events and `bindMiniGame` for global game input
- [vue](packages/integrations/vue/README.md) — Vue composable and directive
- [react](packages/integrations/react/README.md) — React Hook
- [physics](packages/engine/physics/README.md) — Bounds, snapping, inertia and springs
- [devtools](packages/tooling/devtools/README.md) — Recording, playback and debugging
- [test-utils](packages/tooling/test-utils/README.md) — Automated gesture tests
- [bindings](packages/integrations/bindings/README.md) — Shared framework bindings
- [one-touch](packages/one-touch/README.md) — Aggregate entry and subpaths

## Development

Run `pnpm run typecheck` and `pnpm run test` from the root. The first checks source files, examples, packed declarations and README snippets. The second runs unit, package, host and browser tests. Install the Playwright browsers before the first run.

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

[Roadmap](https://one-touch.ntnyq.dev/develop/roadmap) · [Release checks](https://one-touch.ntnyq.dev/develop/release) · [MIT](LICENSE)
