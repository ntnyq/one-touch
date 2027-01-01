<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/ink</h1>

<p align="center">Generate, hit-test and replay pressure-sensitive strokes.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/ink"><img src="https://img.shields.io/npm/v/@one-touch/ink.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/ink"><img src="https://img.shields.io/npm/dy/@one-touch/ink.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/ink">API Reference</a>
</p>

## Installation

```sh
pnpm add @one-touch/ink
```

## Exports

- **Functions** `createStroke`, `getStrokeOutline`, `hitTestStroke`, `replayStroke`
- **Types** `InkSample`, `StrokePoint`, `BrushOptions`

## Usage

The same API is available from `one-touch/ink`.

`createStroke(samples, options?)` converts `InkSample[]` into `StrokePoint[]` with finite local coordinates `x`, `y`, a nondecreasing millisecond timestamp `time` and a diameter `width`. Input `pressure` ranges from 0 to 1 and defaults to 0.5. Empty input produces an empty array.

`BrushOptions` defaults to `{ minWidth: 1, maxWidth: 6, speedScale: 1, taper: 0, smooth: true }`. Smoothing uses a triangular filter that preserves endpoints. Width interpolates between ordered nonnegative limits using `pressure / (1 + speed / speedScale)`. Speed uses scene units/ms and is zero for the first sample and equal timestamps. Use a positive speed scale. A positive taper fades both ends to zero over that distance, except for stationary dots. Sparse segments gain interpolated samples at the taper boundaries. All numeric settings must be finite.

Close the polygon returned by `getStrokeOutline(stroke)` and use a nonzero fill so crossings stay filled. Caps and joins approximate circular arcs with line segments. Consecutive coincident samples use the widest diameter. `hitTestStroke(stroke, center, radius = 0)` checks the same fill and boundary against a circular eraser with a nonnegative radius. `replayStroke(stroke, elapsed)` takes nonnegative milliseconds from the first sample, includes simultaneous points and interpolates position and width between samples.

```ts
import {
  createStroke,
  getStrokeOutline,
  hitTestStroke,
  replayStroke,
} from '@one-touch/ink'

const stroke = createStroke([
  { x: 0, y: 0, time: 100, pressure: 0.4 },
  { x: 10, y: 0, time: 120, pressure: 1 },
])
const frame = replayStroke(stroke, 10)
getStrokeOutline(frame)
hitTestStroke(stroke, { x: 5, y: 0 }, 2) // true
```

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
