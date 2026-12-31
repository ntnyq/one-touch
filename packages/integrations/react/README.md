<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/react</h1>

<p align="center">Manage gesture sessions in React components with Hooks.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/react"><img src="https://img.shields.io/npm/v/@one-touch/react.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/react"><img src="https://img.shields.io/npm/dy/@one-touch/react.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/react">API Reference</a>
</p>

## Installation

```sh
pnpm add @one-touch/react
```

Requires React 18 or 19.

## Usage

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

The component cleans up on unmount. To select recognizers, pass a stable `plugins` tuple to `usePluginGesture`.

Bindings compare plain plugin options by their first-level fields using `Object.is`. Replace nested objects and arrays with new references to apply changes. Editing a nested value in place keeps the current installation.

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
