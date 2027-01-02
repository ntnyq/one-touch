<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/core</h1>

<p align="center">跟踪触点并生成输入帧，可独立于手势识别器使用。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/core"><img src="https://img.shields.io/npm/v/@one-touch/core.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/core"><img src="https://img.shields.io/npm/dy/@one-touch/core.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/core">API 参考</a>
</p>

## 安装

```sh
pnpm add @one-touch/core
```

## 用法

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

用 `normalizeTouch` 转换触摸事件，再调用 `session.feed()`。需要内置手势识别时，从 `one-touch` 导入 `createGesture`。

会话会冻结已接收的帧、中心点、两个触点列表、各触点及其笔数据。修改前请先复制所需数据。原始输入和 `rawEvent` 仍由调用方管理。

`mapPoint` 对两个列表中的每一项分别调用一次。同一 ID 在两个列表中的坐标可以不同。手动取消时复用已映射的坐标。

`pointerCancel` 默认为 `'session'`，一个触点取消会结束整个会话。设置 `pointerCancel: 'contact'` 后，`cancel` 帧只保留 `points` 中仍在跟踪且未列入 `changedPoints` 的触点。局部取消时 `isLast` 为 `false`。仅含无关 ID 的取消会被忽略。没有剩余触点、`changedPoints` 为空或调用 `cancel()` 时，整个会话结束。

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
