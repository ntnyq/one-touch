<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/miniprogram</h1>

<p align="center">处理小程序和小游戏的触摸事件。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/miniprogram"><img src="https://img.shields.io/npm/v/@one-touch/miniprogram.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/miniprogram"><img src="https://img.shields.io/npm/dy/@one-touch/miniprogram.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/miniprogram">API 参考</a>
</p>

## 安装

```sh
pnpm add @one-touch/miniprogram @one-touch/recognizers
```

## 用法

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

将 `touchstart`、`touchmove`、`touchend`、`touchcancel` 分别绑定到 `onTouchStart`、`onTouchMove`、`onTouchEnd`、`onTouchCancel`，转发原始事件。小游戏使用 `bindMiniGame` 监听全局输入，退出时调用返回的解绑函数。

对同一宿主和同一实例重复调用 `bindMiniGame` 会在添加监听器前抛错。重新绑定前请先解绑。多个实例可以共用同一宿主。

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
