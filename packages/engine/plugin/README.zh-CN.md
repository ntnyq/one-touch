<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/plugin</h1>

<p align="center">定义自定义手势插件和识别器。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/plugin"><img src="https://img.shields.io/npm/v/@one-touch/plugin.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/plugin"><img src="https://img.shields.io/npm/dy/@one-touch/plugin.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/plugin">API 参考</a>
</p>

## 安装

```sh
pnpm add @one-touch/plugin @one-touch/manager
```

## 用法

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

`defineRecognizer` 是 `definePlugin` 的别名。调用 `manager.destroy()` 释放资源。

[插件开发指南](https://one-touch.ntnyq.dev/zh/develop/plugin-api)

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
