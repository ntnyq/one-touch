<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/physics</h1>

<p align="center">Model inertia, spring motion and snapping after release.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/physics"><img src="https://img.shields.io/npm/v/@one-touch/physics.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/physics"><img src="https://img.shields.io/npm/dy/@one-touch/physics.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/physics">API Reference</a>
</p>

## Installation

```sh
pnpm add @one-touch/physics
```

## Usage

```ts
import {
  clamp,
  createDecay,
  createSpring,
  rubberband,
  snap,
} from '@one-touch/physics'

const x = rubberband(120, 0, 100, 20) // 110
const target = clamp(x, 0, 100) // 100
const rebound = createSpring(x, target)
console.log(rebound(1000)) // { value: 100, velocity: 0, isDone: true }

const slide = createDecay(0, 1)
console.log(slide(1000).value) // 198
console.log(snap(slide(1000).value, [0, 100, 200])) // 200
```

Pass elapsed milliseconds since release to each sampler. Velocity uses position units per millisecond.

## API

| Function                      | Purpose                             |
| ----------------------------- | ----------------------------------- |
| `createDecay`, `createSpring` | Sample inertia or spring motion     |
| `clamp`, `rubberband`         | Limit movement or resist overscroll |
| `snap`                        | Find the nearest target             |
| `createViewport`              | Manage pan and zoom bounds          |

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
