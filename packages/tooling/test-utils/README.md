<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/test-utils</h1>

<p align="center">Simulate touch input in unit and browser tests.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/test-utils"><img src="https://img.shields.io/npm/v/@one-touch/test-utils.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/test-utils"><img src="https://img.shields.io/npm/dy/@one-touch/test-utils.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/test-utils">API Reference</a>
</p>

## Installation

```sh
pnpm add -D @one-touch/test-utils one-touch
```

## Usage

```ts
import assert from 'node:assert/strict'
import { createGestureDriver } from '@one-touch/test-utils'
import { createGesture } from 'one-touch'

let taps = 0
const driver = createGestureDriver(clock =>
  createGesture({ clock, onTap: () => taps++ }),
)
try {
  driver.tap({ x: 10, y: 20 })
  assert.equal(taps, 1)
} finally {
  driver.destroy()
}
```

## Entry Points

| Entry                               | Environment                  |
| ----------------------------------- | ---------------------------- |
| `@one-touch/test-utils`             | Unit tests                   |
| `@one-touch/test-utils/dom`         | DOM                          |
| `@one-touch/test-utils/miniprogram` | Mini programs and mini games |
| `@one-touch/test-utils/playwright`  | Playwright                   |

The Playwright driver rejects `advance`, `tap` and `drag` durations above 2,147,483,647 ms with `RangeError` before changing contacts or sending input. Use a logical clock for longer delays.

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
