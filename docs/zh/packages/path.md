# @one-touch/path

在局部坐标系中测量、采样和处理折线轨迹。

## 导出

- **函数** [`getPathLength`](../api/path.md#get-path-length)、[`getPathBounds`](../api/path.md#get-path-bounds)、[`getPathDirection`](../api/path.md#get-path-direction)、[`isClosedPath`](../api/path.md#is-closed-path)、[`getSignedArea`](../api/path.md#get-signed-area)、[`getClosestPoint`](../api/path.md#get-closest-point)、[`getPointAtLength`](../api/path.md#get-point-at-length)、[`resamplePath`](../api/path.md#resample-path)、[`smoothPath`](../api/path.md#smooth-path)、[`simplifyPath`](../api/path.md#simplify-path)

## 用法

各函数接收按采集顺序排列的 `{ x, y }` 数组，坐标须为有限数，距离沿用输入单位。所有函数均保留原始输入，也可从 `one-touch/path` 导入。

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

| 调用                                  | 结果                                                                                                              |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `getPathLength(points)`               | 累加相邻点间的距离。少于两个点时返回零。                                                                          |
| `getPathBounds(points)`               | 返回轴对齐包围矩形，空轨迹返回 `undefined`。                                                                      |
| `getPathDirection(points)`            | 从起点指向终点的角度，屏幕坐标中从 x 轴正向顺时针计量，单位为度。首尾重合时返回零，少于两个点时返回 `undefined`。 |
| `isClosedPath(points, tolerance = 0)` | 至少有三个采样点，且首尾距离小于或等于容差时返回真。                                                              |
| `getSignedArea(points)`               | 自动连接首尾计算有向面积。屏幕坐标中顺时针为正，逆时针为负。                                                      |
| `getClosestPoint(points, point)`      | 返回各线段上距查询点最近的位置，等距时取路径中先出现的位置。                                                      |
| `getPointAtLength(points, length)`    | 按距起点的累计长度插值，超出范围时返回对应端点。                                                                  |
| `resamplePath(points, spacing)`       | 跨折点按间距的整数倍采样。末段不足一个间距时保留终点，所有点重合时只返回一个点。                                  |
| `smoothPath(points)`                  | 按 ¼、½、¼ 的权重平滑一次，保留两端。                                                                             |
| `simplifyPath(points, tolerance)`     | 使用 Ramer–Douglas–Peucker 算法保留端点，仅在最大偏差大于容差时拆分线段。                                         |

两个点查询函数对空轨迹返回 `undefined`，对单点轨迹返回该点。数组处理函数对空轨迹返回空数组。非有限参数、负容差、非正间距或超过 100 万个输出采样点会触发 `RangeError`。
