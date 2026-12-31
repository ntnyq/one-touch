<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/react</h1>

<p align="center">通过 Hook 管理 React 组件中的手势会话。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/react"><img src="https://img.shields.io/npm/v/@one-touch/react.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/react"><img src="https://img.shields.io/npm/dy/@one-touch/react.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/react">API 参考</a>
</p>

## 安装

```sh
pnpm add @one-touch/react
```

需要 React 18 或 19。

## 用法

```tsx
import { useGesture } from '@one-touch/react'
import { useRef, useState } from 'react'

export function Surface() {
  const committed = useRef(0)
  const [x, setX] = useState(0)
  const { ref } = useGesture({
    touchAction: 'pan-y',
    pan: { threshold: 6 },
    onPan: ({ movement }) => setX(committed.current + movement.x),
    onPanEnd({ movement }) {
      committed.current += movement.x
      setX(committed.current)
    },
    onPanCancel: () => setX(committed.current),
  })
  return <div ref={ref}>X = {x}</div>
}
```

组件卸载时自动清理手势会话。按需注册识别器时，向 `usePluginGesture` 传入引用稳定的 `plugins` 元组。

绑定使用 `Object.is` 比较普通插件配置对象的第一层字段。更新嵌套对象或数组时请传入新引用。原地修改嵌套值会保留当前安装的插件。

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
