# @one-touch/math

Use `event.matrix` from `onTransform` in [Vue](vue.md) or [React](react.md). Keep a separate starting matrix for each element to avoid applying the same accumulated transform twice.

For [custom recognizers](../guide/composition.md), compare `getDistance(start, frame.center)` with a threshold in input units. Match points by ID before calling `getAngle`. Swapping endpoints reverses direction.

Use `one-touch/math` for standalone geometry. A `Point` has numeric x and y coordinates, increasing rightward and downward.

Platform handlers preserve fractional viewport coordinates. For an element at (100, 60), the contact (112.5, 80) is at (12.5, 20) locally. Apply the same conversion to all contacts before calculating a center or matrix.

The Worklets plugin can compile `getAngle`, `getDistance`, `getCenter`, `composeTransform`, `containsPoint` and `getIntersectionArea` for UI use. Convert native radians to degrees for `composeTransform`. [React Native Reanimated](react-native-reanimated.md)

## Exports

Import these names from `@one-touch/math` or `one-touch/math`.

- **Functions** [`getAngle`](../api/math-geometry.md#get-angle), [`getCenter`](../api/math-geometry.md#get-center), [`composeTransform`](../api/math-matrix.md#compose-transform), [`createCanvasMapper`](../api/math-matrix.md#create-canvas-mapper), [`getDistance`](../api/math-geometry.md#get-distance), [`containsPoint`](../api/math-rect.md#contains-point), [`getIntersectionArea`](../api/math-rect.md#get-intersection-area), [`lerp`](../api/math-scalar.md#lerp), [`inverseLerp`](../api/math-scalar.md#inverse-lerp), [`mapRange`](../api/math-scalar.md#map-range), [`normalizeAngle`](../api/math-scalar.md#normalize-angle), [`getAngleDelta`](../api/math-scalar.md#get-angle-delta), [`invertMatrix`](../api/math-matrix.md#invert-matrix), [`multiplyMatrix`](../api/math-matrix.md#multiply-matrix), [`transformPoint`](../api/math-matrix.md#transform-point), [`transformRect`](../api/math-matrix.md#transform-rect), [`getBoundingRect`](../api/math-rect.md#get-bounding-rect), [`getUnionRect`](../api/math-rect.md#get-union-rect), [`getIntersectionRect`](../api/math-rect.md#get-intersection-rect), [`intersectsRect`](../api/math-rect.md#intersects-rect), [`add`](../api/math-vector.md#add), [`subtract`](../api/math-vector.md#subtract), [`multiply`](../api/math-vector.md#multiply), [`normalize`](../api/math-vector.md#normalize), [`dot`](../api/math-vector.md#dot), [`cross`](../api/math-vector.md#cross), [`containsCirclePoint`](../api/math-geometry.md#contains-circle-point), [`containsPolygonPoint`](../api/math-geometry.md#contains-polygon-point), [`getClosestPointOnSegment`](../api/math-geometry.md#get-closest-point-on-segment)
- **Types** [`Matrix`](../api/math-matrix.md#matrix), [`Point`](../api/math-geometry.md#point), [`Rect`](../api/math-rect.md#rect)

Only `@one-touch/math` exports the following members.

- **Constants** [`TURN_DEGREES`](../api/math-scalar.md#turn-degrees)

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

`containsPoint` includes the boundary of the rectangle. `getIntersectionArea` returns the shared area of two rectangles, or zero if only their edges touch.

## Coordinate conversion and interpolation

Use `multiplyMatrix(left, right)` to apply the right matrix first. Use `transformPoint(matrix, point)` for a position and `transformRect(matrix, rect)` for the axis-aligned bounds of all four transformed corners. `invertMatrix(matrix)` reverses the mapping and throws `RangeError` for a singular matrix or non-finite inverse.

`getBoundingRect(points)` returns the enclosing rectangle or `undefined` for an empty list. `getUnionRect(a, b)` encloses two rectangles, including any gap. `getIntersectionRect(a, b)` returns `undefined` and `intersectsRect(a, b)` returns false when the shared area is zero, including touching edges.

`normalizeAngle(angle)` wraps degrees to `[-180, 180)`. `getAngleDelta(from, to)` gives the shortest signed clockwise turn, so 179° to −179° gives +2°.

`lerp(start, end, t)` maps progress to a value. `inverseLerp(start, end, value)` recovers progress. `mapRange(value, inStart, inEnd, outStart, outEnd)` combines both operations. All three allow reversed ranges and extrapolation. Equal input endpoints give progress zero and map to the output start.

```ts
import { invertMatrix, transformPoint, transformRect } from 'one-touch/math'
import type { Matrix } from 'one-touch/math'

const matrix: Matrix = [2, 0, 0, 2, 10, 4]
const local = transformPoint(invertMatrix(matrix), { x: 16, y: 12 })
const bounds = transformRect(matrix, { ...local, width: 5, height: 3 })
console.log(local, bounds) // { x: 3, y: 4 }, { x: 16, y: 12, width: 10, height: 6 }
```

## Vectors and hit testing

Use `add(a, b)`, `subtract(a, b)` and `multiply(vector, scalar)` with points in the same coordinates. `normalize(vector)` returns a unit vector and leaves zero at zero. `dot(a, b)` measures alignment. The signed scalar `cross(a, b)` is positive for a clockwise turn in screen coordinates.

`containsCirclePoint(center, radius, point)` accepts a finite nonnegative radius. `containsPolygonPoint(vertices, point)` closes the outline implicitly and uses even-odd filling. Fewer than three vertices return false. Both tests include the boundary. `getClosestPointOnSegment(a, b, point)` clamps to the endpoints and returns the start when they coincide.

```ts
import { normalize, subtract } from '@one-touch/math'

normalize(subtract({ x: 5, y: 5 }, { x: 2, y: 1 })) // { x: 0.6, y: 0.8 }
```
