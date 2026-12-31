<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/recognizers</h1>

<p align="center">使用预设手势或按需选择识别器。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/recognizers"><img src="https://img.shields.io/npm/v/@one-touch/recognizers.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/recognizers"><img src="https://img.shields.io/npm/dy/@one-touch/recognizers.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/recognizers">API 参考</a>
</p>

## 安装

```sh
pnpm add @one-touch/recognizers @one-touch/manager
```

## 用法

```ts
import { createManager } from '@one-touch/manager'
import { createPan } from '@one-touch/recognizers'

export const gesture = createManager({
  plugins: [createPan({ axis: 'x', threshold: 8 })],
  onPan: event => console.log(event.movement.x),
})
```

使用 `createBasicGesture()` 加载预设手势。上例仅注册拖动识别器。卸载时调用 `gesture.destroy()`。

## 支持的手势

| 类别     | 识别器                                                  |
| -------- | ------------------------------------------------------- |
| 点击     | Tap (Single Tap, Double Tap), Multi Tap, Two Finger Tap |
| 按压     | Long Press, Press Repeat                                |
| 移动     | Pan, Swipe, Edge Swipe, Multi Finger Swipe              |
| 多点触控 | Multi Touch, Pinch, Rotate, Two Finger Pan, Transform   |
| 组合手势 | Double Tap Pan, Long Press Pan                          |

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
