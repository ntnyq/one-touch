<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/test-utils</h1>

<p align="center">在单元测试和浏览器测试中模拟触摸输入。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/test-utils"><img src="https://img.shields.io/npm/v/@one-touch/test-utils.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/test-utils"><img src="https://img.shields.io/npm/dy/@one-touch/test-utils.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/test-utils">API 参考</a>
</p>

## 安装

```sh
pnpm add -D @one-touch/test-utils one-touch
```

## 用法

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

## 导入路径

| 入口                                | 环境           |
| ----------------------------------- | -------------- |
| `@one-touch/test-utils`             | 单元测试       |
| `@one-touch/test-utils/dom`         | DOM            |
| `@one-touch/test-utils/miniprogram` | 小程序和小游戏 |
| `@one-touch/test-utils/playwright`  | Playwright     |

Playwright 驱动的 `advance`、`tap` 和 `drag` 时长超过 2,147,483,647 毫秒时，会在改变触点或发送输入前以 `RangeError` 拒绝操作。测试更长延迟时请使用逻辑时钟。

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
