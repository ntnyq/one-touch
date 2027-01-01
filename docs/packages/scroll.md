# @one-touch/scroll

Distribute nested scroll deltas and inertia.

## Exports

- **Functions** [`createScroll`](../api/scroll.md#create-scroll), [`scrollBy`](../api/scroll.md#scroll-by), [`createScrollInertia`](../api/scroll.md#create-scroll-inertia)
- **Types** [`ScrollState`](../api/scroll.md#scroll-state), [`ScrollResult`](../api/scroll.md#scroll-result)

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
