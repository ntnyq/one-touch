<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/math</h1>

<p align="center">计算距离、角度、中心点和仿射变换。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/math"><img src="https://img.shields.io/npm/v/@one-touch/math.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/math"><img src="https://img.shields.io/npm/dy/@one-touch/math.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/math">API 参考</a>
</p>

## 安装

```sh
pnpm add @one-touch/math
```

## 用法

```ts
import { getAngle, getCenter, getDistance } from '@one-touch/math'

const a = { x: 0, y: 0 }
const b = { x: 3, y: 4 }
console.log(getDistance(a, b), getAngle(a, b), getCenter([a, b]))
```

## API

| 函数                 | 用途                             |
| -------------------- | -------------------------------- |
| `getDistance`        | 两点间的距离                     |
| `getAngle`           | 顺时针角度，单位为度             |
| `getCenter`          | 平均位置，空数组返回 `undefined` |
| `composeTransform`   | 组合仿射变换                     |
| `createCanvasMapper` | 将客户端坐标映射到画布坐标       |

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
