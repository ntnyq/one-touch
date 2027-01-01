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

Compile `clamp`, `rubberband` and `snap` with the Worklets plugin to call them on the UI thread. [React Native Reanimated](https://one-touch.ntnyq.dev/packages/react-native-reanimated)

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

## Zoom, rotation and snapping

`createTransformMapper(options?)` accepts `TransformMappingOptions`. Pass cumulative `onTransform` samples to the returned function to obtain display `scale`, `rotation` and `origin`. The original event and matrix stay unchanged.

- Scale uses `scale ** scaleSensitivity`. Rotation uses `rotation * rotationSensitivity`. Both sensitivities are finite nonnegative numbers, defaulting to 1. Zero fixes scale at 1 or rotation at 0 respectively.
- `snapAngles` defaults to an empty array. The nearest orientation repeats every 360 degrees, preserving completed turns. The first listed angle wins ties. `snapTolerance` accepts 0–180 degrees inclusive and defaults to 5.
- `origin` follows the contact center unless given a fixed `{ x, y }`. Convert coordinates to offsets from the fitted content center before calling `view.zoom(scale, { pivot, delta })`. Use `view.zoom(scale, { delta })` to zoom around the viewport center.

```ts
import { createTransformMapper } from '@one-touch/physics'

const map = createTransformMapper({
  scaleSensitivity: 0.5,
  snapAngles: [0, 90, 180, 270],
})
const display = map({ scale: 4, rotation: 448, center: { x: 20, y: 10 } })
console.log(display.scale, display.rotation) // 2, 450
```

## Predicting and sampling a release

`getDecayTarget(from, velocity, options?: DecayOptions)` predicts where `createDecay` stops. Velocity is in units per millisecond. The defaults are `friction = 0.005` per millisecond and `restSpeed = 0.01` units per millisecond. At or below the speed threshold the result is `from`.

`createInertia(from, velocity, options?: InertiaOptions)` accepts the same settings and optional finite `min` and `max` bounds independently. A release outside the range springs back to the crossed edge. Otherwise the nearest entry in a nonempty `snapPoints` list wins, with ties going to the first entry. The target is then clamped. Without snapping or a boundary crossing, motion follows free decay. Sample elapsed milliseconds since release until `isDone` is true.

```ts
import { createInertia, getDecayTarget } from '@one-touch/physics'

const sample = createInertia(120, 1.2, {
  min: 0,
  max: 600,
  snapPoints: [0, 200, 400, 600],
})
console.log(getDecayTarget(120, 1.2)) // 358
console.log(sample(2000)) // { value: 400, velocity: 0, isDone: true }
```

## Tweens and two-dimensional springs

Sample both functions with finite, nonnegative elapsed milliseconds. Each sample depends only on the specified time and initial settings.

`createTween(from, to, options: TweenOptions)` returns a sampler producing `MotionState`. Supply a finite nonnegative `duration` in milliseconds. Zero finishes immediately. The default interpolation is linear. A pure `easing(t)` maps progress from 0 to 1 to a finite fraction and should preserve both endpoints. Velocity uses a numerical derivative for custom easing. At or after the duration the sampler returns the exact target and zero velocity.

`createSpring2D(from, to, options?: Spring2DOptions)` takes `MotionVector` positions and optional initial `velocity` in units per millisecond (default zero on both axes). Both axes share the frequency and rest thresholds of `createSpring`. The result contains vector `value` and `velocity`. Stop when `isDone` is true for both axes.

```ts
import { createTween, createSpring2D } from '@one-touch/physics'

const fade = createTween(0, 1, { duration: 200, easing: t => t * t })
console.log(fade(100).value) // 0.25
const spring = createSpring2D({ x: 0, y: 10 }, { x: 20, y: 30 })
console.log(spring(2000).value) // { x: 20, y: 30 }
```

## Release and tracking

- `createSnap(points, options?)(position, velocity)` copies a nonempty target list. Below `SnapOptions.threshold` (0.5 units/ms) or at rest, choose the nearest point. At the threshold or faster, project by `projection` (100 ms) and choose the closest target strictly ahead. If none remains, use the nearest endpoint. Ties preserve input order.
- `createFriction(from, velocity, deceleration)` uses constant positive deceleration in units/ms² until rest. `createBounce(from, velocity, options)` starts inside distinct `BounceOptions.min` and `max` walls. Each impact retains `restitution` (0–1, default 0.5) of speed and stops at or below `restSpeed` (0.01 units/ms). Both samplers take elapsed milliseconds since release and return `MotionState`.
- `createFollow(from, halfLife)` keeps state per axis. Pass the current target and **frame interval** in milliseconds. With a fixed target the gap halves after each positive half-life.

```ts
import { createFollow, createSnap } from '@one-touch/physics'

const target = createSnap([0, 100, 200])(10, 0.5)
const follow = createFollow(0, 50)
follow(target, 50) // 50
follow(target, 50) // 75
```

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
