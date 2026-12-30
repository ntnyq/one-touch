# @one-touch/physics

Limit a drag to a range, resist overscroll, snap to a nearby target or sample motion after release. The package has no runtime dependencies. For two-dimensional motion, sample each axis separately.

## Exports

Import these names from `@one-touch/physics` or `one-touch/physics`.

- **Functions** `clamp`, `createViewport`, `rubberband`, `snap`, `createDecay`, `createSpring`
- **Types** `DecayOptions`, `SpringOptions`, `MotionState`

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

`zoom(scale, pivot?, delta?)` uses an absolute scale, a center-relative focal point and incremental center movement. Both vectors default to zero. `pan(delta, extent?)` clamps translation unless given a positive overscroll extent. `release(velocity, points?)` takes signed pixels/ms and optional arrays of x and y targets. Each axis rebounds from overscroll or snaps near its projected decay endpoint. Sample elapsed milliseconds until isDone. Call `interrupt()` on touch start and teardown to invalidate previous samples.

Call `interrupt()` on a new press during rebound and resume with `pan(delta, extent)` using the same elastic extent. Zero movement preserves the last rendered position. Stale samples cannot overwrite the new drag.
