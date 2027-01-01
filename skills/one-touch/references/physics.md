# Motion after release

Import from `one-touch/physics`. Keep positions, limits, snap points and velocities in the same coordinate space. Velocity is signed units/ms. Use elapsed milliseconds from release across all axes.

- `clamp(x, min, max)` enforces hard bounds. `rubberband(raw, min, max, extent)` compresses overshoot. Keep raw and displayed values separate.
- `snap(value, points)` chooses the nearest target, with the first winning a tie. Use a nonempty list.
- `createDecay(from, velocity)` samples inertia. Clamp at the first boundary for a hard stop. `createSpring(from, to, { velocity })` returns to a target. Both samplers return `{ value, velocity, isDone }`.

## Sample a rebound

A drag reaches 120 px on a track ending at 100 px. With 20 px of resistance extent, the displayed position starts at 110 px. Release from that displayed position to avoid a jump.

```ts
import { clamp, createSpring, rubberband } from 'one-touch/physics'

const displayed = rubberband(120, 0, 100, 20)
const target = clamp(displayed, 0, 100)
const sample = createSpring(displayed, target)
console.log(sample(0).value) // 110
console.log(sample(100).value) // Between 100 and 110
console.log(sample(1000)) // { value: 100, velocity: 0, isDone: true }
```

## Viewport animation

Extend [the preview](../examples/imagePreview.ts) inside its mount function. Use the following helpers with its `viewport` and `render`.

```ts
let frameId = 0

function interrupt() {
  cancelAnimationFrame(frameId)
  viewport.interrupt()
}

function animate(velocity: { x: number; y: number }) {
  interrupt()
  const sample = viewport.release(velocity)
  const start = performance.now()
  function tick(now: number) {
    const { view, isDone } = sample(Math.max(0, now - start))
    render(view)
    if (!isDone) frameId = requestAnimationFrame(tick)
  }
  frameId = requestAnimationFrame(tick)
}
```

Call `interrupt()` on press before saving the starting state, on cancellation, on hide and during cleanup. In `onTransformEnd` call `animate(releaseVelocity)` only on the final lift (`isLast`). For elastic drags resume `viewport.pan(delta, extent)` with the same positive extent after interrupting a rebound. Verify that zero movement keeps the last displayed position.

## Zoom, rotation and snapping

`createTransformMapper(options?)` accepts `TransformMappingOptions`. Pass cumulative `onTransform` samples to the returned function to obtain display `scale`, `rotation` and `origin`. The original event and matrix stay unchanged.

- Scale uses `scale ** scaleSensitivity`. Rotation uses `rotation * rotationSensitivity`. Both sensitivities are finite nonnegative numbers, defaulting to 1. Zero fixes scale at 1 or rotation at 0 respectively.
- `snapAngles` defaults to an empty array. The nearest orientation repeats every 360 degrees, preserving completed turns. The first listed angle wins ties. `snapTolerance` accepts 0–180 degrees inclusive and defaults to 5.
- `origin` follows the contact center unless given a fixed `{ x, y }`. Convert coordinates to offsets from the fitted content center before calling `view.zoom(scale, { pivot, delta })`. Use `view.zoom(scale, { delta })` to zoom around the viewport center.

```ts
import { createTransformMapper } from 'one-touch/physics'

const map = createTransformMapper({
  scaleSensitivity: 0.5,
  snapAngles: [0, 90, 180, 270],
})
const display = map({ scale: 4, rotation: 448, center: { x: 20, y: 10 } })
console.log(display.scale, display.rotation) // 2, 450
```
