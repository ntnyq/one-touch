# @one-touch/math

Use `event.matrix` from `onTransform` in [Vue](vue.md) or [React](react.md). Keep a separate starting matrix for each element to avoid applying the same accumulated transform twice.

For [custom recognizers](../guide/composition.md), compare `getDistance(start, frame.center)` with a threshold in input units. Match points by ID before calling `getAngle`. Swapping endpoints reverses direction.

Use `one-touch/math` for standalone geometry. A `Point` has numeric x and y coordinates, increasing rightward and downward.

Platform handlers preserve fractional viewport coordinates. For an element at (100, 60), the contact (112.5, 80) is at (12.5, 20) locally. Apply the same conversion to all contacts before calculating a center or matrix.

## Exports

Import these names from `@one-touch/math` or `one-touch/math`.

- **Functions** `getAngle`, `getCenter`, `composeTransform`, `createCanvasMapper`, `getDistance`
- **Types** `Matrix`, `Point`

Only `@one-touch/math` exports the following members.

- **Constants** `TURN_DEGREES`

`TURN_DEGREES.half` is 180 and `TURN_DEGREES.full` is 360. `composeTransform` returns a six-element affine matrix.

## API

| Function                                     | Result                                                                                                                         |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `getDistance(a, b)`                          | Euclidean distance in input units                                                                                              |
| `getAngle(a, b)`                             | Clockwise degrees from the positive x-axis in [-180, 180], zero for coincident points                                          |
| `getCenter(points)`                          | Mean position, or undefined for an empty list                                                                                  |
| `composeTransform(matrix, from, to, change)` | Apply `change.deltaScale` and clockwise `change.deltaRotation` in degrees about the old center, then move it to the new center |

A `Matrix` is a readonly tuple `[a, b, c, d, e, f]`. It maps (x, y) to (a·x + c·y + e, b·x + d·y + f). The order matches Canvas setTransform and CSS matrix with transform-origin at (0, 0).

## Example

Double the size around a fixed pivot. The offset keeps (10, 0) in place.

```ts
import { composeTransform } from 'one-touch/math'

const pivot = { x: 10, y: 0 }
const matrix = composeTransform([1, 0, 0, 1, 0, 0], pivot, pivot, {
  deltaScale: 2,
  deltaRotation: 0,
})
console.log(matrix) // [2, 0, 0, 2, -10, 0]
```

Compare centers and distances after replay using the original coordinate units. Keep fractional values when saving contacts. See [Recording, playback and debugging](devtools.md).

## Canvas and WebGL coordinates

`createCanvasMapper({ left, top, pixelRatio, matrix }?)` returns a function from `Point` to `Point`. It subtracts the viewport origin (default 0, 0), multiplies by backing pixels per CSS pixel (default 1), then inverts the scene-to-buffer `Matrix` (default identity). Invalid offsets, nonpositive or nonfinite ratios and singular matrices throw `RangeError`.

[Platform compatibility](../develop/compatibility.md)

## Integration and upgrades

Import `Matrix` with `import type`. Use `@one-touch/math` for `TURN_DEGREES` and either entry for `createCanvasMapper`.

[Release checks and compatibility](../develop/release.md)
