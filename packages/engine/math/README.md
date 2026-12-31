<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/math</h1>

<p align="center">Calculate distances, angles, centers and affine transforms.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/math"><img src="https://img.shields.io/npm/v/@one-touch/math.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/math"><img src="https://img.shields.io/npm/dy/@one-touch/math.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/math">API Reference</a>
</p>

## Installation

```sh
pnpm add @one-touch/math
```

## Usage

```ts
import { getAngle, getCenter, getDistance } from '@one-touch/math'

const a = { x: 0, y: 0 }
const b = { x: 3, y: 4 }
console.log(getDistance(a, b), getAngle(a, b), getCenter([a, b]))
```

## API

| Function             | Purpose                                        |
| -------------------- | ---------------------------------------------- |
| `getDistance`        | Distance between two points                    |
| `getAngle`           | Clockwise angle in degrees                     |
| `getCenter`          | Mean position or `undefined` for an empty list |
| `composeTransform`   | Compose affine transforms                      |
| `createCanvasMapper` | Map client coordinates to canvas space         |

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
