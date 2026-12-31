<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/dom</h1>

<p align="center">将手势绑定到 DOM 元素并控制原生滚动。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/dom"><img src="https://img.shields.io/npm/v/@one-touch/dom.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/dom"><img src="https://img.shields.io/npm/dy/@one-touch/dom.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/dom">API 参考</a>
</p>

## 安装

```sh
pnpm add @one-touch/dom @one-touch/recognizers
```

## 用法

调用 `mount(element)` 显示水平拖动距离，保留浏览器原生纵向滚动。卸载时调用返回的清理函数。

```ts
import { bindGesture } from '@one-touch/dom'
import { createBasicGesture } from '@one-touch/recognizers'

export function mount(surface: HTMLElement) {
  const gesture = createBasicGesture({
    pan: { axis: 'x' },
    onPan: ({ movement }) => {
      surface.textContent = `Δx = ${movement.x}px`
    },
  })
  const unbind = bindGesture(surface, gesture, { touchAction: 'pan-y' })
  return () => {
    try {
      unbind()
    } finally {
      gesture.destroy()
    }
  }
}
```

## API

| 函数                        | 用途                             |
| --------------------------- | -------------------------------- |
| `bindGesture`               | 转发指针或触摸输入               |
| `bindWheel`、`bindTrackpad` | 处理滚轮输入或归一化的滚动和缩放 |
| `bindHover`                 | 跟踪指针悬停                     |
| `consumeScroll`             | 在可滚动范围内应用拖动位移       |

对同一元素和同一实例重复调用 `bindGesture` 会在修改监听器或样式前抛错。重新绑定前请先解绑。多个实例可以绑定同一元素。

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
