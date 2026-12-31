<p align="center"><img src="./logo.svg" width="96" height="96" alt="OneTouch"></p>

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

## Installation

```sh
pnpm add one-touch
```

Install React 18 or 19 for `one-touch/react`, or Vue 3.3 or later in the 3.x series for `one-touch/vue`.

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

## Entry Points

| Entry                                                                       | Purpose                                                     |
| --------------------------------------------------------------------------- | ----------------------------------------------------------- |
| [`one-touch`](https://one-touch.ntnyq.dev/packages/one-touch)               | Preset gestures                                             |
| [`one-touch/dom`](https://one-touch.ntnyq.dev/packages/dom)                 | Bind gestures to DOM elements and control native scrolling. |
| [`one-touch/miniprogram`](https://one-touch.ntnyq.dev/packages/miniprogram) | Handle touch events in mini programs and mini games.        |
| [`one-touch/react`](https://one-touch.ntnyq.dev/packages/react)             | Manage gesture sessions in React components with Hooks.     |
| [`one-touch/vue`](https://one-touch.ntnyq.dev/packages/vue)                 | Bind gestures in Vue with composables or a directive.       |
| [`one-touch/recognizers`](https://one-touch.ntnyq.dev/packages/recognizers) | Use preset gestures or select individual recognizers.       |
| [`one-touch/manager`](https://one-touch.ntnyq.dev/packages/manager)         | Register recognizers and coordinate competing gestures.     |

[All entry points and exports](https://one-touch.ntnyq.dev/guide/api)

Treat input frames as read-only. Use `updateOptions()` to merge one level of recognizer settings. Unbind before attaching the same instance to the same target again.

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
