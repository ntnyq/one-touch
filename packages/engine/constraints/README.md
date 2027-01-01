<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/constraints</h1>

<p align="center">Combine position, size and snapping constraints.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/constraints"><img src="https://img.shields.io/npm/v/@one-touch/constraints.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/constraints"><img src="https://img.shields.io/npm/dy/@one-touch/constraints.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/constraints">API Reference</a>
</p>

## Installation

```sh
pnpm add @one-touch/constraints
```

## Usage

The same API is available from `one-touch/constraints`.

A `Constraint<T>` maps a value to the same type. `composeConstraints(...constraints)` applies them from left to right. With no arguments it preserves the input. Put hard bounds last so snapping cannot move the point outside the allowed area.

```ts
import {
  composeConstraints,
  restrictAxis,
  restrictBounds,
  snapToGrid,
} from '@one-touch/constraints'

const constrain = composeConstraints(
  restrictAxis('x', { x: 0, y: 12 }),
  snapToGrid({ x: 10 }),
  restrictBounds({ x: 0, y: 0, width: 95, height: 40 }),
)
constrain({ x: 98, y: 22 }) // { x: 95, y: 12 }
```

## Geometry

Use finite coordinates in the same local space. Factories capture their configuration. Invalid geometry throws `RangeError`.

| Factory                                 | Result                                                                                                                                                                                                                                                                    |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `restrictAxis(axis, origin?)`           | `Axis` selects the free coordinate (`'x'` or `'y'`). The other coordinate comes from the origin, defaulting to (0, 0).                                                                                                                                                    |
| `restrictLine(angle, origin?)`          | Project onto an infinite line through the origin (default (0, 0)). Angles increase clockwise from positive x in screen coordinates.                                                                                                                                       |
| `restrictBounds(rect)`                  | Clamp to the inclusive edges of a rectangle with nonnegative width and height.                                                                                                                                                                                            |
| `restrictCircle(center, radius)`        | Keep points in the disk. Project outside points to its edge. The radius must be finite and nonnegative.                                                                                                                                                                   |
| `restrictCircumference(center, radius)` | Always project to the edge. The center maps to the rightmost point.                                                                                                                                                                                                       |
| `restrictPolygon(points)`               | Supply at least three vertices. The polygon closes automatically and uses even-odd fill. Exterior points project to the closest edge.                                                                                                                                     |
| `restrictPath(points)`                  | Project to the closest segment of an open polyline. The first segment wins ties. A singleton fixes the position.                                                                                                                                                          |
| `restrictSize(options?)`                | Clamp a `Size` with `width` and `height`. `SizeOptions.minSize` defaults to zero per dimension and `maxSize` to infinity. With positive finite `aspectRatio`, clamp width against both dimensions and derive height as width divided by ratio. Incompatible limits throw. |

## Snapping

| Factory                             | Result                                                                                                      |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `snapToGrid({ x, y })`              | Round to the nearest multiple of each finite nonnegative spacing. Zero or omission disables the axis.       |
| `snapToAnchors(points, tolerance)`  | Choose the nearest point by Euclidean distance from a nonempty list.                                        |
| `snapToGuides({ x, y }, tolerance)` | Choose the closest coordinate in each optional array independently.                                         |
| `snapToAngles(angles, tolerance)`   | Snap a number in degrees while retaining full turns. For example, `snapToAngles([90], 5)(448)` returns 450. |

Tolerance includes the boundary. The first candidate wins ties. Outside tolerance the input stays unchanged. Point and guide tolerances accept nonnegative distances including infinity. Angular tolerance ranges from 0 to 180 degrees.

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
