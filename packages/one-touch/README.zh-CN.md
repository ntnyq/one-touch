<p align="center"><img src="./logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">OneTouch</h1>

<p align="center">适用于 Web 和小程序的类型安全多点触控手势库。</p>

<p align="center">
  <a href="https://github.com/ntnyq/one-touch/actions"><img src="https://github.com/ntnyq/one-touch/workflows/CI/badge.svg" alt="CI"></a>
  <a href="https://www.npmjs.com/package/one-touch"><img src="https://img.shields.io/npm/v/one-touch.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/one-touch"><img src="https://img.shields.io/npm/dy/one-touch.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/guide/playground">在线演示</a>
</p>

## 安装

```sh
pnpm add one-touch
```

使用 `one-touch/react` 时需安装 React 18 或 19，使用 `one-touch/vue` 时需安装 Vue 3.3 及以上的 3.x 版本。

## 用法

调用 `mount(element)` 显示水平拖动距离，保留浏览器原生纵向滚动。卸载时调用返回的清理函数。

```ts
import { createGesture } from 'one-touch'
import { bindGesture } from 'one-touch/dom'

export function mount(surface: HTMLElement) {
  const gesture = createGesture({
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

## 导入路径

| 入口                                                                           | 用途                                    |
| ------------------------------------------------------------------------------ | --------------------------------------- |
| [`one-touch`](https://one-touch.ntnyq.dev/zh/packages/one-touch)               | 预设手势                                |
| [`one-touch/dom`](https://one-touch.ntnyq.dev/zh/packages/dom)                 | 将手势绑定到 DOM 元素并控制原生滚动。   |
| [`one-touch/miniprogram`](https://one-touch.ntnyq.dev/zh/packages/miniprogram) | 处理小程序和小游戏的触摸事件。          |
| [`one-touch/react`](https://one-touch.ntnyq.dev/zh/packages/react)             | 通过 Hook 管理 React 组件中的手势会话。 |
| [`one-touch/vue`](https://one-touch.ntnyq.dev/zh/packages/vue)                 | 通过组合式函数或指令在 Vue 中绑定手势。 |
| [`one-touch/recognizers`](https://one-touch.ntnyq.dev/zh/packages/recognizers) | 使用预设手势或按需选择识别器。          |
| [`one-touch/manager`](https://one-touch.ntnyq.dev/zh/packages/manager)         | 注册识别器并协调手势竞争。              |

[全部入口和导出项](https://one-touch.ntnyq.dev/zh/guide/api)

输入帧只读。使用 `updateOptions()` 浅合并识别器配置。将同一实例重新绑定到同一目标前，请先解绑。

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
