<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/bindings</h1>

<p align="center">Share gesture lifecycle logic across framework adapters.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/bindings"><img src="https://img.shields.io/npm/v/@one-touch/bindings.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/bindings"><img src="https://img.shields.io/npm/dy/@one-touch/bindings.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/bindings">API Reference</a>
</p>

## Installation

```sh
pnpm add @one-touch/bindings
```

## Usage

```ts
import { createBinding } from '@one-touch/bindings'

export function mount(element: HTMLElement) {
  const controller = createBinding()
  controller.update({ onTap: event => console.log(event.center) })
  controller.binding.ref(element)
  return controller.dispose
}
```

Call the returned function on unmount. Use `createPluginBinding` for an explicit set of recognizers.

Bindings compare plain plugin options by their first-level fields using `Object.is`. Replace nested objects and arrays with new references to apply changes. Editing a nested value in place keeps the current installation.

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
