# @one-touch/ink

Generate, hit-test and replay pressure-sensitive strokes.

## Exports

- **Functions** [`createStroke`](../api/ink.md#create-stroke), [`getStrokeOutline`](../api/ink.md#get-stroke-outline), [`hitTestStroke`](../api/ink.md#hit-test-stroke), [`replayStroke`](../api/ink.md#replay-stroke)
- **Types** [`InkSample`](../api/ink.md#ink-sample), [`StrokePoint`](../api/ink.md#stroke-point), [`BrushOptions`](../api/ink.md#brush-options)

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
