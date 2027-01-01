<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/math</h1>

<p align="center">计算距离、角度、中心点和仿射变换。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/math"><img src="https://img.shields.io/npm/v/@one-touch/math.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/math"><img src="https://img.shields.io/npm/dy/@one-touch/math.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/math">API 参考</a>
</p>

使用 Worklets 插件编译后，可在 UI 线程调用 `getAngle`、`getDistance`、`getCenter`、`composeTransform`、`containsPoint` 和 `getIntersectionArea`。将原生旋转弧度转换成角度后再传给 `composeTransform`。 [React Native Reanimated](https://one-touch.ntnyq.dev/zh/packages/react-native-reanimated)

## 安装

```sh
pnpm add @one-touch/math
```

## 用法

```ts
import { getAngle, getCenter, getDistance } from '@one-touch/math'

const a = { x: 0, y: 0 }
const b = { x: 3, y: 4 }
console.log(getDistance(a, b), getAngle(a, b), getCenter([a, b]))
```

## API

| 函数                  | 用途                             |
| --------------------- | -------------------------------- |
| `getDistance`         | 两点间的距离                     |
| `getAngle`            | 顺时针角度，单位为度             |
| `getCenter`           | 平均位置，空数组返回 `undefined` |
| `composeTransform`    | 组合仿射变换                     |
| `createCanvasMapper`  | 将客户端坐标映射到画布坐标       |
| `containsPoint`       | 判断点是否在矩形内，包含边界     |
| `getIntersectionArea` | 计算矩形相交面积                 |

`Rect` 使用左上角坐标 `x`、`y` 和非负尺寸 `width`、`height`。

## 坐标转换与插值

`multiplyMatrix(left, right)` 先应用右侧矩阵，再应用左侧矩阵。`transformPoint(matrix, point)` 转换点坐标，`transformRect(matrix, rect)` 返回变换后四个顶点的轴对齐包围盒。`invertMatrix(matrix)` 计算逆矩阵，遇到奇异矩阵或非有限的逆矩阵系数时抛出 `RangeError`。

`getBoundingRect(points)` 返回点集的最小包围矩形，空数组返回 `undefined`。`getUnionRect(a, b)` 返回包含两个矩形及其间隙的最小矩形。交集面积为零时，包括仅边缘接触的情况，`getIntersectionRect(a, b)` 返回 `undefined`，`intersectsRect(a, b)` 返回 false。

`normalizeAngle(angle)` 将角度归一化到 `[-180, 180)`。`getAngleDelta(from, to)` 返回最短有符号角度差，顺时针为正，从 179° 转到 −179° 得到 +2°。

`lerp(start, end, t)` 根据进度计算数值，`inverseLerp(start, end, value)` 根据数值计算进度。`mapRange(value, inStart, inEnd, outStart, outEnd)` 组合这两步。三者均支持反向区间和外推。输入区间两端相等时，进度为零，映射结果为输出区间起点。

```ts
import { invertMatrix, transformPoint, transformRect } from '@one-touch/math'
import type { Matrix } from '@one-touch/math'

const matrix: Matrix = [2, 0, 0, 2, 10, 4]
const local = transformPoint(invertMatrix(matrix), { x: 16, y: 12 })
const bounds = transformRect(matrix, { ...local, width: 5, height: 3 })
console.log(local, bounds) // { x: 3, y: 4 }, { x: 16, y: 12, width: 10, height: 6 }
```

## 向量与命中检测

同一坐标系内用 `add(a, b)`、`subtract(a, b)` 和 `multiply(vector, scalar)` 计算向量和、差与标量乘积。`normalize(vector)` 返回单位向量，零向量保持为零。`dot(a, b)` 计算点积，`cross(a, b)` 返回二维叉积的标量值，在屏幕坐标中顺时针转向为正。

`containsCirclePoint(center, radius, point)` 接受有限非负半径。`containsPolygonPoint(vertices, point)` 自动闭合轮廓并按奇偶规则判断，少于三个顶点时返回 false。两种检测均包含边界。`getClosestPointOnSegment(a, b, point)` 将投影限制在线段内，端点重合时返回起点。

```ts
import { normalize, subtract } from '@one-touch/math'

normalize(subtract({ x: 5, y: 5 }, { x: 2, y: 1 })) // { x: 0.6, y: 0.8 }
```

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
