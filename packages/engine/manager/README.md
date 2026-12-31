<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/manager</h1>

<p align="center">Register recognizers and coordinate competing gestures.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/manager"><img src="https://img.shields.io/npm/v/@one-touch/manager.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/manager"><img src="https://img.shields.io/npm/dy/@one-touch/manager.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/manager">API Reference</a>
</p>

## Installation

```sh
pnpm add @one-touch/manager @one-touch/recognizers
```

## Usage

```ts
import { createManager, createRaceRule } from '@one-touch/manager'
import { createLongPress, createPan } from '@one-touch/recognizers'

export const manager = createManager({
  plugins: [createPan(), createLongPress()],
  rules: [createRaceRule('pan', 'longPress')],
  onPan: event => console.log(event.movement),
  onLongPress: frame => console.log(frame.center),
})
```

The first recognizer to activate wins the race. Use `createNestedGesture` to hand a drag from a child to its parent. Call `manager.destroy()` on disposal.

[Composition rules](https://one-touch.ntnyq.dev/guide/composition)

At creation, a top-level plugin option replaces that plugin’s factory settings in full. Later, `updateOptions()` merges plain objects one level deep, including objects with a null prototype. Nested values are replaced as a whole.

When scheduling a host timer, the manager throws `RangeError` for delays above 2,147,483,647 ms. An injected `clock` can support longer finite delays.

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
