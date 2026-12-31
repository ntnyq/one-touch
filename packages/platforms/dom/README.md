<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/dom</h1>

<p align="center">Bind gestures to DOM elements and control native scrolling.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/dom"><img src="https://img.shields.io/npm/v/@one-touch/dom.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/dom"><img src="https://img.shields.io/npm/dy/@one-touch/dom.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/dom">API Reference</a>
</p>

## Installation

```sh
pnpm add @one-touch/dom @one-touch/recognizers
```

## Usage

Call `mount(element)` to display horizontal drag distance. The browser handles vertical scrolling. Call the returned function on unmount.

```ts
import { bindGesture } from '@one-touch/dom'
import { createBasicGesture } from '@one-touch/recognizers'

export function mount(surface: HTMLElement) {
  const gesture = createBasicGesture({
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

## API

| Function                    | Purpose                                                |
| --------------------------- | ------------------------------------------------------ |
| `bindGesture`               | Forward pointer or touch input                         |
| `bindWheel`, `bindTrackpad` | Handle wheel input or normalized scrolling and zooming |
| `bindHover`                 | Track pointer hover                                    |
| `consumeScroll`             | Apply the scrollable part of a drag                    |

Calling `bindGesture` twice for the same element and session throws before listeners or styles change. Unbind before rebinding. Different sessions may share an element.

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
