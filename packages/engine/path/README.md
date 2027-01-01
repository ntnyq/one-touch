<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/path</h1>

<p align="center">Measure, sample and filter a polyline in local coordinates.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/path"><img src="https://img.shields.io/npm/v/@one-touch/path.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/path"><img src="https://img.shields.io/npm/dy/@one-touch/path.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/path">API Reference</a>
</p>

## Installation

```sh
pnpm add @one-touch/path
```

## Usage

Pass an ordered array of finite `{ x, y }` positions to each function. Distances use input units. The functions leave the input unchanged. All ten functions are also available from `one-touch/path`.

```ts
import {
  getPathLength,
  getPointAtLength,
  resamplePath,
  simplifyPath,
  smoothPath,
} from '@one-touch/path'

const points = [
  { x: 0, y: 0 },
  { x: 3, y: 0 },
  { x: 3, y: 4 },
]
console.log(getPathLength(points)) // 7
console.log(getPointAtLength(points, 4)) // { x: 3, y: 1 }
const stroke = smoothPath(simplifyPath(resamplePath(points, 2), 0.5))
console.log(stroke.length) // 4
```

| Call                                  | Result                                                                                                                                          |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `getPathLength(points)`               | Sum of consecutive segment lengths, zero for fewer than two points.                                                                             |
| `getPathBounds(points)`               | Axis-aligned rectangle, or `undefined` for an empty path.                                                                                       |
| `getPathDirection(points)`            | Angle from first to last in degrees, clockwise from positive x on screen. Coincident ends give zero. Fewer than two points give `undefined`.    |
| `isClosedPath(points, tolerance = 0)` | Requires at least three samples and endpoint distance at most the tolerance.                                                                    |
| `getSignedArea(points)`               | Implicitly closes the polygon. Clockwise screen order gives positive area, counterclockwise negative.                                           |
| `getClosestPoint(points, point)`      | Closest point on any segment. The first wins ties.                                                                                              |
| `getPointAtLength(points, length)`    | Interpolates by distance from the start, clamping to the endpoints.                                                                             |
| `resamplePath(points, spacing)`       | Samples at multiples of the spacing across corners. Keeps the last point even for a shorter final interval. A stationary path yields one point. |
| `smoothPath(points)`                  | One pass with weights ¼, ½, ¼. Both endpoints stay fixed.                                                                                       |
| `simplifyPath(points, tolerance)`     | Ramer–Douglas–Peucker simplification retains endpoints and splits segments when deviation exceeds tolerance.                                    |

Both point queries return `undefined` for empty input and the sole vertex for a singleton. Array operations return an empty array for empty input. Nonfinite arguments, negative tolerances, nonpositive spacing and requests above 1,000,000 samples throw `RangeError`.

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
