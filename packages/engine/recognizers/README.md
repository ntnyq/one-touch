<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/recognizers</h1>

<p align="center">Use preset gestures or select individual recognizers.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/recognizers"><img src="https://img.shields.io/npm/v/@one-touch/recognizers.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/recognizers"><img src="https://img.shields.io/npm/dy/@one-touch/recognizers.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/recognizers">API Reference</a>
</p>

## Installation

```sh
pnpm add @one-touch/recognizers @one-touch/manager
```

## Usage

```ts
import { createManager } from '@one-touch/manager'
import { createPan } from '@one-touch/recognizers'

export const gesture = createManager({
  plugins: [createPan({ axis: 'x', threshold: 8 })],
  onPan: event => console.log(event.movement.x),
})
```

Use `createBasicGesture()` for the preset. The example installs only Pan. Call `gesture.destroy()` on disposal.

## Gestures

| Category    | Recognizers                                             |
| ----------- | ------------------------------------------------------- |
| Tap         | Tap (Single Tap, Double Tap), Multi Tap, Two Finger Tap |
| Press       | Long Press, Press Repeat                                |
| Motion      | Pan, Swipe, Edge Swipe, Multi Finger Swipe              |
| Multi-touch | Multi Touch, Pinch, Rotate, Two Finger Pan, Transform   |
| Combined    | Double Tap Pan, Long Press Pan                          |

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
