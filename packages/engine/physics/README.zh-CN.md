<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/physics</h1>

<p align="center">模拟松手后的惯性运动、弹簧回弹和吸附。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/physics"><img src="https://img.shields.io/npm/v/@one-touch/physics.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/physics"><img src="https://img.shields.io/npm/dy/@one-touch/physics.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/physics">API 参考</a>
</p>

## 安装

```sh
pnpm add @one-touch/physics
```

## 用法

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

向采样函数传入松手后经过的毫秒数。速度单位为每毫秒移动的位置单位数。

## API

| 函数                          | 用途                           |
| ----------------------------- | ------------------------------ |
| `createDecay`、`createSpring` | 对惯性运动或弹簧运动采样       |
| `clamp`、`rubberband`         | 限制移动范围或在越界时施加阻力 |
| `snap`                        | 查找最近的吸附点               |
| `createViewport`              | 管理平移和缩放边界             |

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
