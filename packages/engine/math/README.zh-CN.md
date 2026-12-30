<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

# @one-touch/math

[English](README.md) · 简体中文 · [文档](https://one-touch.ntnyq.dev/zh/) · [API 与示例](https://one-touch.ntnyq.dev/zh/packages/math)

计算距离、顺时针角度（单位为度）、触点平均位置和仿射变换。`getCenter([])` 返回 `undefined`。

运行 `pnpm add @one-touch/math` 安装。

平台处理器保留视口坐标的小数部分。若元素左上角位于 (100, 60)，触点 (112.5, 80) 对应元素内的 (12.5, 20)。在计算中心或矩阵前，对所有触点应用同一坐标转换。

## 导出

以下成员可从 `@one-touch/math` 或 `one-touch/math` 导入。

- **函数** `getAngle`、`getCenter`、`composeTransform`、`createCanvasMapper`、`getDistance`
- **类型** `Matrix`、`Point`

以下成员仅由 `@one-touch/math` 导出。

- **常量** `TURN_DEGREES`

`TURN_DEGREES.half` 为 180，`TURN_DEGREES.full` 为 360。`composeTransform` 返回包含 6 个元素的仿射变换矩阵。

## 示例

```ts
import { getAngle, getCenter, getDistance } from '@one-touch/math'

const a = { x: 0, y: 0 }
const b = { x: 3, y: 4 }
console.log(getDistance(a, b), getAngle(a, b), getCenter([a, b]))
```

回放后按原坐标单位比较中心和距离，保存触点时保留小数。 详见[录制、回放与调试](https://one-touch.ntnyq.dev/zh/packages/devtools)。

## Canvas 和 WebGL 坐标

`createCanvasMapper({ left, top, pixelRatio, matrix }?)` 返回从 `Point` 到 `Point` 的函数。先减去容器在视口中的偏移（默认均为 0），再乘以每个 CSS 像素对应的缓冲区像素数（默认 1），最后应用场景到缓冲区的 `Matrix` 的逆矩阵（默认单位矩阵）。偏移无效、像素比非正或非有限、矩阵不可逆时抛出 `RangeError`。

[平台兼容矩阵](https://one-touch.ntnyq.dev/zh/develop/compatibility)

## 接入与升级

用 `import type` 导入 `Matrix`。`TURN_DEGREES` 由 `@one-touch/math` 单独导出，两个入口均可导入 `createCanvasMapper`。

[发布检查与兼容性](https://one-touch.ntnyq.dev/zh/develop/release)
