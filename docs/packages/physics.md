# @one-touch/physics

Limit a drag to a range, resist overscroll, snap to a nearby target or sample motion after release. The package has no runtime dependencies. For two-dimensional motion, sample each axis separately.

Compile `clamp`, `rubberband` and `snap` with the Worklets plugin to call them on the UI thread. [React Native Reanimated](react-native-reanimated.md)

## Exports

Import these names from `@one-touch/physics` or `one-touch/physics`.

- **Functions** [`clamp`](../api/viewport.md#clamp), [`createTransformMapper`](../api/viewport.md#create-transform-mapper), [`createViewport`](../api/viewport.md#create-viewport), [`rubberband`](../api/viewport.md#rubberband), [`snap`](../api/viewport.md#snap), [`createDecay`](../api/physics.md#create-decay), [`createSpring`](../api/spring.md#create-spring), [`createInertia`](../api/physics.md#create-inertia), [`getDecayTarget`](../api/physics.md#get-decay-target), [`createTween`](../api/spring.md#create-tween), [`createSpring2D`](../api/spring.md#create-spring2-d), [`createSnap`](../api/viewport.md#create-snap), [`createFriction`](../api/physics.md#create-friction), [`createBounce`](../api/physics.md#create-bounce), [`createFollow`](../api/spring.md#create-follow)
- **Types** [`DecayOptions`](../api/physics.md#decay-options), [`SpringOptions`](../api/spring.md#spring-options), [`MotionState`](../api/physics.md#motion-state), [`TransformMappingOptions`](../api/viewport.md#transform-mapping-options), [`InertiaOptions`](../api/physics.md#inertia-options), [`TweenOptions`](../api/spring.md#tween-options), [`Spring2DOptions`](../api/spring.md#spring2-d-options), [`MotionVector`](../api/spring.md#motion-vector), [`SnapOptions`](../api/viewport.md#snap-options), [`BounceOptions`](../api/physics.md#bounce-options)

## API

| Function                                | Result                                                                                                                                   |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `clamp(value, min, max)`                | Limit the position to the inclusive range. `clamp(120, 0, 100)` returns 100.                                                             |
| `rubberband(value, min, max, extent)`   | Preserve positions in range and compress overshoot toward a limit of `extent` on either side. `rubberband(120, 0, 100, 20)` returns 110. |
| `snap(value, points)`                   | Return the nearest point in a readonly array of numbers. The first wins a tie, so `snap(5, [10, 0])` returns 10.                         |
| `createDecay(from, velocity, options?)` | Return an exponential decay sampler starting at `from` with signed initial velocity `velocity`.                                          |
| `createSpring(from, to, options?)`      | Return a critically damped spring sampler moving from `from` toward `to`.                                                                |

### Sampling motion

Both factories return `(time: number) => MotionState`. Pass elapsed milliseconds since release. For example, sample consecutive frames at 16 and 32 ms with `sample(16)` and `sample(32)`. The application schedules frames. Skipping frames preserves the final position.

| Readonly field | Type      | Meaning                                           |
| -------------- | --------- | ------------------------------------------------- |
| `value`        | `number`  | Position in input units                           |
| `velocity`     | `number`  | Signed velocity in input units per millisecond    |
| `isDone`       | `boolean` | When true, velocity is zero and sampling can stop |

### Options

All fields are optional.

| Type            | Field          | Default | Meaning                                                |
| --------------- | -------------- | ------- | ------------------------------------------------------ |
| `DecayOptions`  | `friction`     | 0.005   | Exponential decay rate per millisecond                 |
| `DecayOptions`  | `restSpeed`    | 0.01    | Stopping speed in input units per millisecond          |
| `SpringOptions` | `velocity`     | 0       | Signed initial velocity in input units per millisecond |
| `SpringOptions` | `frequency`    | 0.02    | Angular frequency in radians per millisecond           |
| `SpringOptions` | `restSpeed`    | 0.01    | Speed tolerance in input units per millisecond         |
| `SpringOptions` | `restDistance` | 0.1     | Distance tolerance in input units                      |

Decay stops when the absolute velocity reaches `restSpeed`. If the initial speed is already at or below this threshold, the position stays at `from`. The spring uses both distance and speed to determine when to settle. Its final value is exactly `to`.

All numbers must be finite. Supply `min <= max`, at least one snap point and nonnegative sample times. Use positive values for `extent`, `friction`, `frequency`, `restSpeed` and `restDistance`. Invalid arguments throw `RangeError`.

## Example

In a browser, apply resistance to the raw drag position. On release outside the range, start a spring at the displayed position. Inside the range, start inertia and clamp it at the first boundary. Call the returned cancellation function on the next press or on unmount.

```ts
import { clamp, createDecay, createSpring, rubberband } from 'one-touch/physics'

export function release(
  raw: number,
  velocity: number,
  render: (x: number) => void,
) {
  const x = rubberband(raw, 0, 300, 80)
  const target = clamp(x, 0, 300)
  const inside = x === target
  const sample = inside ? createDecay(x, velocity) : createSpring(x, target)
  const start = performance.now()
  let id = requestAnimationFrame(tick)

  function tick(now: number) {
    const { value, isDone } = sample(Math.max(0, now - start))
    const position = inside ? clamp(value, 0, 300) : value
    render(position)
    if (!isDone && position === value) id = requestAnimationFrame(tick)
  }
  return () => cancelAnimationFrame(id)
}
```

## Motion units

Keep position, bounds, snap targets and velocity in the same units as the input. When converting CSS pixels to a 2× drawing buffer, double positions, velocity and `restSpeed`. Keep elapsed milliseconds and decay friction unchanged.

## Integration and upgrades

Sample both axes with the same elapsed time. After a pause, use the total time since release so the result stays independent of the frame rate.

[Release checks and compatibility](../develop/release.md)

## Viewport motion

Call `createViewport(size, maxScale)` with a function returning fitted width and height in pixels. Scale ranges from 1 to maxScale. `getState()` returns { x, y, scale }. Pass a saved state to `restore` after cancellation or layout changes.

`zoom(scale, options?)` applies `options.delta` in pixels before scaling around `options.pivot`, a pixel offset from the viewport center. Movement defaults to zero and the pivot defaults to the center. The absolute scale is clamped between 1 and `maxScale`, then translation is constrained to the content bounds. `pan(delta, extent?)` clamps translation unless given a positive overscroll extent. `release(velocity, points?)` takes signed pixels/ms and optional arrays of x and y targets. Each axis rebounds from overscroll or snaps near its projected decay endpoint. Sample elapsed milliseconds until isDone. Call `interrupt()` on touch start and teardown to invalidate previous samples.

Call `interrupt()` on a new press during rebound and resume with `pan(delta, extent)` using the same elastic extent. Zero movement preserves the last rendered position. Stale samples cannot overwrite the new drag.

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
import { createInertia, getDecayTarget } from 'one-touch/physics'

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
