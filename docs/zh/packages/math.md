# @one-touch/math

在 [Vue](vue.md) 或 [React](react.md) 的 `onTransform` 回调中，使用 `event.matrix` 更新元素。每个元素单独保存初始矩阵，避免重复应用累计变换。

编写[自定义识别器](../guide/composition.md)时，可用 `getDistance(start, frame.center)` 判断位移是否达到阈值。调用 `getAngle` 前按触点 ID 匹配端点，交换端点会改变方向。

通过 `one-touch/math` 独立计算几何数据。`Point` 的 x 和 y 为数值，分别向右、向下递增。

平台处理器保留视口坐标的小数部分。若元素左上角位于 (100, 60)，触点 (112.5, 80) 对应元素内的 (12.5, 20)。在计算中心或矩阵前，对所有触点应用同一坐标转换。

使用 Worklets 插件编译后，可在 UI 线程调用 `getAngle`、`getDistance`、`getCenter`、`composeTransform`、`containsPoint` 和 `getIntersectionArea`。将原生旋转弧度转换成角度后再传给 `composeTransform`。 [React Native Reanimated](react-native-reanimated.md)

## 导出

以下成员可从 `@one-touch/math` 或 `one-touch/math` 导入。

- **函数** [`getAngle`](../api/math-geometry.md#get-angle)、[`getCenter`](../api/math-geometry.md#get-center)、[`composeTransform`](../api/math-matrix.md#compose-transform)、[`createCanvasMapper`](../api/math-matrix.md#create-canvas-mapper)、[`getDistance`](../api/math-geometry.md#get-distance)、[`containsPoint`](../api/math-rect.md#contains-point)、[`getIntersectionArea`](../api/math-rect.md#get-intersection-area)、[`lerp`](../api/math-scalar.md#lerp)、[`inverseLerp`](../api/math-scalar.md#inverse-lerp)、[`mapRange`](../api/math-scalar.md#map-range)、[`normalizeAngle`](../api/math-scalar.md#normalize-angle)、[`getAngleDelta`](../api/math-scalar.md#get-angle-delta)、[`invertMatrix`](../api/math-matrix.md#invert-matrix)、[`multiplyMatrix`](../api/math-matrix.md#multiply-matrix)、[`transformPoint`](../api/math-matrix.md#transform-point)、[`transformRect`](../api/math-matrix.md#transform-rect)、[`getBoundingRect`](../api/math-rect.md#get-bounding-rect)、[`getUnionRect`](../api/math-rect.md#get-union-rect)、[`getIntersectionRect`](../api/math-rect.md#get-intersection-rect)、[`intersectsRect`](../api/math-rect.md#intersects-rect)、[`add`](../api/math-vector.md#add)、[`subtract`](../api/math-vector.md#subtract)、[`multiply`](../api/math-vector.md#multiply)、[`normalize`](../api/math-vector.md#normalize)、[`dot`](../api/math-vector.md#dot)、[`cross`](../api/math-vector.md#cross)、[`containsCirclePoint`](../api/math-geometry.md#contains-circle-point)、[`containsPolygonPoint`](../api/math-geometry.md#contains-polygon-point)、[`getClosestPointOnSegment`](../api/math-geometry.md#get-closest-point-on-segment)
- **类型** [`Matrix`](../api/math-matrix.md#matrix)、[`Point`](../api/math-geometry.md#point)、[`Rect`](../api/math-rect.md#rect)

以下成员仅由 `@one-touch/math` 导出。

- **常量** [`TURN_DEGREES`](../api/math-scalar.md#turn-degrees)

`TURN_DEGREES.half` 为 180，`TURN_DEGREES.full` 为 360。`composeTransform` 返回包含 6 个元素的仿射变换矩阵。

## API

| 函数                                         | 结果                                                                                            |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `getDistance(a, b)`                          | 欧氏距离，单位与输入一致                                                                        |
| `getAngle(a, b)`                             | 从 x 轴正向起算的顺时针角度，范围为 [-180°, 180°]，重合时为 0                                   |
| `getCenter(points)`                          | 触点平均坐标，空列表返回 undefined                                                              |
| `composeTransform(matrix, from, to, change)` | 绕旧中心按 `change.deltaScale` 缩放并顺时针旋转 `change.deltaRotation` 度，再将旧中心移至新中心 |

`Matrix` 为只读元组 `[a, b, c, d, e, f]`，将 (x, y) 映射到 (a·x + c·y + e, b·x + d·y + f)。参数顺序适用于 Canvas 的 setTransform 和变换原点为 (0, 0) 的 CSS matrix。

## 示例

绕固定中心放大两倍。矩阵的平移分量使 (10, 0) 保持原位。

```ts
import { composeTransform } from 'one-touch/math'

const pivot = { x: 10, y: 0 }
const matrix = composeTransform([1, 0, 0, 1, 0, 0], pivot, pivot, {
  deltaScale: 2,
  deltaRotation: 0,
})
console.log(matrix) // [2, 0, 0, 2, -10, 0]
```

回放后按原坐标单位比较中心和距离，保存触点时保留小数。 详见[录制、回放与调试](devtools.md)。

## Canvas 和 WebGL 坐标

`createCanvasMapper({ left, top, pixelRatio, matrix }?)` 返回从 `Point` 到 `Point` 的函数。先减去容器在视口中的偏移（默认均为 0），再乘以每个 CSS 像素对应的缓冲区像素数（默认 1），最后应用场景到缓冲区的 `Matrix` 的逆矩阵（默认单位矩阵）。偏移无效、像素比非正或非有限、矩阵不可逆时抛出 `RangeError`。

[平台兼容矩阵](../develop/compatibility.md)

## 接入与升级

用 `import type` 导入 `Matrix`。`TURN_DEGREES` 由 `@one-touch/math` 单独导出，两个入口均可导入 `createCanvasMapper`。

[发布检查与兼容性](../develop/release.md)

`containsPoint` 判断点是否位于矩形内，包含边界。`getIntersectionArea` 返回两个矩形的重叠面积，仅接触边界时返回 0。

## 坐标转换与插值

`multiplyMatrix(left, right)` 先应用右侧矩阵，再应用左侧矩阵。`transformPoint(matrix, point)` 转换点坐标，`transformRect(matrix, rect)` 返回变换后四个顶点的轴对齐包围盒。`invertMatrix(matrix)` 计算逆矩阵，遇到奇异矩阵或非有限的逆矩阵系数时抛出 `RangeError`。

`getBoundingRect(points)` 返回点集的最小包围矩形，空数组返回 `undefined`。`getUnionRect(a, b)` 返回包含两个矩形及其间隙的最小矩形。交集面积为零时，包括仅边缘接触的情况，`getIntersectionRect(a, b)` 返回 `undefined`，`intersectsRect(a, b)` 返回 false。

`normalizeAngle(angle)` 将角度归一化到 `[-180, 180)`。`getAngleDelta(from, to)` 返回最短有符号角度差，顺时针为正，从 179° 转到 −179° 得到 +2°。

`lerp(start, end, t)` 根据进度计算数值，`inverseLerp(start, end, value)` 根据数值计算进度。`mapRange(value, inStart, inEnd, outStart, outEnd)` 组合这两步。三者均支持反向区间和外推。输入区间两端相等时，进度为零，映射结果为输出区间起点。

```ts
import { invertMatrix, transformPoint, transformRect } from 'one-touch/math'
import type { Matrix } from 'one-touch/math'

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
