<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

# @one-touch/math

English · [简体中文](README.zh-CN.md) · [Documentation](https://one-touch.ntnyq.dev/) · [API and examples](https://one-touch.ntnyq.dev/packages/math)

Compute distance, clockwise angles in degrees, the mean position of contacts and affine transforms. `getCenter([])` returns `undefined`.

Install with `pnpm add @one-touch/math`.

Platform handlers preserve fractional viewport coordinates. For an element at (100, 60), the contact (112.5, 80) is at (12.5, 20) locally. Apply the same conversion to all contacts before calculating a center or matrix.

## Exports

Import these names from `@one-touch/math` or `one-touch/math`.

- **Functions** `getAngle`, `getCenter`, `composeTransform`, `createCanvasMapper`, `getDistance`
- **Types** `Matrix`, `Point`

Only `@one-touch/math` exports the following members.

- **Constants** `TURN_DEGREES`

`TURN_DEGREES.half` is 180 and `TURN_DEGREES.full` is 360. `composeTransform` returns a six-element affine matrix.

## Example

```ts
import { getAngle, getCenter, getDistance } from '@one-touch/math'

const a = { x: 0, y: 0 }
const b = { x: 3, y: 4 }
console.log(getDistance(a, b), getAngle(a, b), getCenter([a, b]))
```

Compare centers and distances after replay using the original coordinate units. Keep fractional values when saving contacts. See [Recording, playback and debugging](https://one-touch.ntnyq.dev/packages/devtools).

## Canvas and WebGL coordinates

`createCanvasMapper({ left, top, pixelRatio, matrix }?)` returns a function from `Point` to `Point`. It subtracts the container’s offset in the viewport (default 0, 0), multiplies by backing pixels per CSS pixel (default 1), then inverts the scene-to-buffer `Matrix` (default identity). Invalid offsets, nonpositive or nonfinite ratios and singular matrices throw `RangeError`.

[Platform compatibility](https://one-touch.ntnyq.dev/develop/compatibility)

## Integration and upgrades

Import `Matrix` with `import type`. Use `@one-touch/math` for `TURN_DEGREES` and either entry for `createCanvasMapper`.

[Release checks and compatibility](https://one-touch.ntnyq.dev/develop/release)
