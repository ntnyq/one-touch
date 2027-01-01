<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/scroll</h1>

<p align="center">Distribute nested scroll deltas and inertia.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/scroll"><img src="https://img.shields.io/npm/v/@one-touch/scroll.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/scroll"><img src="https://img.shields.io/npm/dy/@one-touch/scroll.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/scroll">API Reference</a>
</p>

## Installation

```sh
pnpm add @one-touch/scroll
```

## Exports

- **Functions** `createScroll`, `scrollBy`, `createScrollInertia`
- **Types** `ScrollState`, `ScrollResult`

## Usage

The same API is available from `one-touch/scroll`.

`createScroll(content, viewport, offset = 0)` creates a single-axis `ScrollState` with `max = Math.max(0, content - viewport)` and an offset clamped to [0, max]. Use finite, nonnegative lengths. For two axes, maintain two chains.

`scrollBy(states, delta)` consumes a signed increment from inner to outer, with positive values moving toward the end. The returned `ScrollResult` contains new `states`, unconsumed `remaining` and the next eligible `activeIndex` in that direction (−1 for zero delta or no capacity). Feed the returned states into the next drag step.

`createScrollInertia(states, velocity, options?)` snapshots release positions. Velocity uses layout units/ms. The physics `DecayOptions` accept positive finite `friction` (0.005 per ms) and `restSpeed` (0.01 units/ms). Call the sampler with nonnegative elapsed milliseconds since release. It distributes cumulative travel across boundaries without restarting decay. The result adds `velocity` and `isDone`. Stop sampling on completion or new input. The host applies offsets and schedules frames.

```ts
import { createScroll, scrollBy, createScrollInertia } from '@one-touch/scroll'

const inner = createScroll(120, 100, 15)
const outer = createScroll(500, 100)
const drag = scrollBy([inner, outer], 12)
drag.states.map(state => state.offset) // [20, 7]
const sample = createScrollInertia(drag.states, 1)
sample(16).activeIndex // 1
```

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
