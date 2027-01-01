<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/math</h1>

<p align="center">Calculate distances, angles, centers and affine transforms.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/math"><img src="https://img.shields.io/npm/v/@one-touch/math.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/math"><img src="https://img.shields.io/npm/dy/@one-touch/math.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/math">API Reference</a>
</p>

The Worklets plugin can compile `getAngle`, `getDistance`, `getCenter`, `composeTransform`, `containsPoint` and `getIntersectionArea` for UI use. Convert native radians to degrees for `composeTransform`. [React Native Reanimated](https://one-touch.ntnyq.dev/packages/react-native-reanimated)

## Installation

```sh
pnpm add @one-touch/math
```

## Usage

```ts
import { getAngle, getCenter, getDistance } from '@one-touch/math'

const a = { x: 0, y: 0 }
const b = { x: 3, y: 4 }
console.log(getDistance(a, b), getAngle(a, b), getCenter([a, b]))
```

## API

| Function              | Purpose                                        |
| --------------------- | ---------------------------------------------- |
| `getDistance`         | Distance between two points                    |
| `getAngle`            | Clockwise angle in degrees                     |
| `getCenter`           | Mean position or `undefined` for an empty list |
| `composeTransform`    | Compose affine transforms                      |
| `createCanvasMapper`  | Map client coordinates to canvas space         |
| `containsPoint`       | Test a point including rectangle edges         |
| `getIntersectionArea` | Measure the area shared by two rectangles      |

A `Rect` has a top-left origin (`x`, `y`) and nonnegative `width` and `height`.

## Coordinate conversion and interpolation

Use `multiplyMatrix(left, right)` to apply the right matrix first. Use `transformPoint(matrix, point)` for a position and `transformRect(matrix, rect)` for the axis-aligned bounds of all four transformed corners. `invertMatrix(matrix)` reverses the mapping and throws `RangeError` for a singular matrix or non-finite inverse.

`getBoundingRect(points)` returns the enclosing rectangle or `undefined` for an empty list. `getUnionRect(a, b)` encloses two rectangles, including any gap. `getIntersectionRect(a, b)` returns `undefined` and `intersectsRect(a, b)` returns false when the shared area is zero, including touching edges.

`normalizeAngle(angle)` wraps degrees to `[-180, 180)`. `getAngleDelta(from, to)` gives the shortest signed clockwise turn, so 179° to −179° gives +2°.

`lerp(start, end, t)` maps progress to a value. `inverseLerp(start, end, value)` recovers progress. `mapRange(value, inStart, inEnd, outStart, outEnd)` combines both operations. All three allow reversed ranges and extrapolation. Equal input endpoints give progress zero and map to the output start.

```ts
import { invertMatrix, transformPoint, transformRect } from '@one-touch/math'
import type { Matrix } from '@one-touch/math'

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

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
