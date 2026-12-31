<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/miniprogram</h1>

<p align="center">Handle touch events in mini programs and mini games.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/miniprogram"><img src="https://img.shields.io/npm/v/@one-touch/miniprogram.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/miniprogram"><img src="https://img.shields.io/npm/dy/@one-touch/miniprogram.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/miniprogram">API Reference</a>
</p>

## Installation

```sh
pnpm add @one-touch/miniprogram @one-touch/recognizers
```

## Usage

```ts
import { createTouchHandlers } from '@one-touch/miniprogram'
import { createBasicGesture } from '@one-touch/recognizers'

export function setupPage() {
  const gesture = createBasicGesture({
    onTap: frame => console.log(frame.center),
  })
  return {
    ...createTouchHandlers(gesture),
    onHide: gesture.cancel,
    onUnload: gesture.destroy,
  }
}
```

Bind `touchstart`, `touchmove`, `touchend` and `touchcancel` to `onTouchStart`, `onTouchMove`, `onTouchEnd` and `onTouchCancel` respectively. Forward the original events. For global mini game input, use `bindMiniGame` and call its cleanup function on exit.

A second `bindMiniGame` call for the same host and session throws before adding listeners. Unbind before rebinding. Different sessions can share a host.

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
