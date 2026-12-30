<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

# @one-touch/physics

English · [简体中文](README.zh-CN.md) · [Documentation](https://one-touch.ntnyq.dev/) · [API and examples](https://one-touch.ntnyq.dev/packages/physics)

Limit a drag to a range, resist overscroll, snap to the nearest target or sample inertia and spring motion after release. The package has no runtime dependencies. For two-dimensional motion, sample each axis separately.

Install with `pnpm add @one-touch/physics`.

## Exports

Import these names from `@one-touch/physics` or `one-touch/physics`.

- **Functions** `clamp`, `createViewport`, `rubberband`, `snap`, `createDecay`, `createSpring`
- **Types** `DecayOptions`, `SpringOptions`, `MotionState`

## Example

Pass elapsed milliseconds since release to each sampler. In the first example the displayed position returns to the boundary. In the second, inertia stops at 198 and the nearest snap target is 200.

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

## Motion units

Keep position, bounds, snap targets and velocity in the same units as the input. When converting CSS pixels to a 2× drawing buffer, double positions, velocity and `restSpeed`. Keep elapsed milliseconds and decay friction unchanged.

## Integration and upgrades

Sample both axes with the same elapsed time. After a pause, use the total time since release so the result stays independent of the frame rate.

[Release checks and compatibility](https://one-touch.ntnyq.dev/develop/release)

## Viewport motion

Call `createViewport(size, maxScale)` with a function returning fitted width and height in pixels. Scale ranges from 1 to maxScale. `getState()` returns { x, y, scale }. Pass a saved state to `restore` after cancellation or layout changes.

`zoom(scale, pivot?, delta?)` uses an absolute scale, a center-relative focal point and incremental center movement. Both vectors default to zero. `pan(delta, extent?)` clamps translation unless given a positive overscroll extent. `release(velocity, points?)` takes signed pixels/ms and optional arrays of x and y targets. Each axis rebounds from overscroll or snaps near its projected decay endpoint. Sample elapsed milliseconds until isDone. Call `interrupt()` on touch start and teardown to invalidate previous samples.

Call `interrupt()` on a new press during rebound and resume with `pan(delta, extent)` using the same elastic extent. Zero movement preserves the last rendered position. Stale samples cannot overwrite the new drag.
