<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/plugin</h1>

<p align="center">Define custom gesture plugins and recognizers.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/plugin"><img src="https://img.shields.io/npm/v/@one-touch/plugin.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/plugin"><img src="https://img.shields.io/npm/dy/@one-touch/plugin.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/plugin">API Reference</a>
</p>

## Installation

```sh
pnpm add @one-touch/plugin @one-touch/manager
```

## Usage

```ts
import { createManager } from '@one-touch/manager'
import { definePlugin } from '@one-touch/plugin'

const logger = definePlugin({
  name: 'logger',
  events: [],
  setup() {
    return {
      onFrame(frame) {
        console.log(frame.type, frame.timeStamp)
      },
    }
  },
})

export const manager = createManager({ plugins: [logger] })
```

`defineRecognizer` is an alias for `definePlugin`. Call `manager.destroy()` to release resources.

[Plugin development guide](https://one-touch.ntnyq.dev/develop/plugin-api)

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
