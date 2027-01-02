<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/core</h1>

<p align="center">Track contacts and compute gesture frames without recognizers.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/core"><img src="https://img.shields.io/npm/v/@one-touch/core.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/core"><img src="https://img.shields.io/npm/dy/@one-touch/core.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/core">API Reference</a>
</p>

## Installation

```sh
pnpm add @one-touch/core
```

## Usage

```ts
import { createSession, type CoreGestureOptions } from '@one-touch/core'

const options: CoreGestureOptions = {
  onInput: frame => console.log(frame.center),
}
const session = createSession(options)
const point = { id: 1, x: 20, y: 40 }
session.feed({
  type: 'start',
  timeStamp: 0,
  points: [point],
  changedPoints: [point],
})
session.cancel()
session.destroy()
```

Use `normalizeTouch` to convert touch events before calling `session.feed()`. For built-in gestures, use `createGesture` from `one-touch`.

The session freezes each accepted frame, its center, both contact lists, each contact and its pen data. Copy values before editing them. The original input and `rawEvent` stay under the caller’s control.

`mapPoint` runs once per entry in each list. The same ID can have different coordinates in the two lists. Manual cancellation reuses the mapped coordinates.

`pointerCancel` defaults to `'session'`. Set `pointerCancel: 'contact'` to retain previously tracked contacts still in `points` and absent from `changedPoints` on a `cancel` frame. A partial cancellation has `isLast: false`. Changes containing only unrelated IDs are ignored. The session ends when no contacts remain, when `changedPoints` is empty or when you call `cancel()`.

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
