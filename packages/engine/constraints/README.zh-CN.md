<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/constraints</h1>

<p align="center">组合位置、尺寸与吸附约束。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/constraints"><img src="https://img.shields.io/npm/v/@one-touch/constraints.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/constraints"><img src="https://img.shields.io/npm/dy/@one-touch/constraints.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/constraints">API 参考</a>
</p>

## 安装

```sh
pnpm add @one-touch/constraints
```

## 用法

也可从 `one-touch/constraints` 导入以下 API。

约束函数 `Constraint<T>` 的输入与输出类型相同。`composeConstraints(...constraints)` 从左到右依次应用约束，未传参数时返回原值。将边界限制放在最后，可以避免吸附后的位置超出允许范围。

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

## 几何约束

各坐标须为同一局部坐标系中的有限数值。工厂函数在创建时复制配置。无效几何参数会抛出 `RangeError`。

| 工厂函数                                | 结果                                                                                                                                                                                                            |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `restrictAxis(axis, origin?)`           | `Axis` 指定允许移动的坐标轴（`'x'` 或 `'y'`），另一坐标取自原点，原点默认为 (0, 0)。                                                                                                                            |
| `restrictLine(angle, origin?)`          | 投影到经过指定原点的无限直线，原点默认为 (0, 0)。屏幕坐标系中从 x 轴正向顺时针计算角度。                                                                                                                        |
| `restrictBounds(rect)`                  | 将点限制在矩形内，包含边界。宽高须非负。                                                                                                                                                                        |
| `restrictCircle(center, radius)`        | 保留圆内点，将圆外点投影到圆周。半径须为有限非负数。                                                                                                                                                            |
| `restrictCircumference(center, radius)` | 始终投影到圆周。圆心映射到最右侧的点。                                                                                                                                                                          |
| `restrictPolygon(points)`               | 至少传入三个顶点，自动闭合，按奇偶规则判断内外。外部点投影到最近的边。                                                                                                                                          |
| `restrictPath(points)`                  | 投影到开放折线的最近线段。等距时取第一段。只有一个顶点时固定在该点。                                                                                                                                            |
| `restrictSize(options?)`                | 限制 `Size` 的 `width` 和 `height`。`SizeOptions.minSize` 各维默认值为零，`maxSize` 各维默认无上限。指定有限正数 `aspectRatio` 时，先按宽高限制计算允许的宽度，再用宽度除以宽高比得到高度。约束冲突时抛出异常。 |

## 吸附

| 工厂函数                            | 结果                                                                               |
| ----------------------------------- | ---------------------------------------------------------------------------------- |
| `snapToGrid({ x, y })`              | 各轴分别舍入到最接近的网格间距整数倍。间距须为有限非负数，零或省略表示该轴不吸附。 |
| `snapToAnchors(points, tolerance)`  | 按欧氏距离从非空锚点列表选择最近点。                                               |
| `snapToGuides({ x, y }, tolerance)` | 分别从可选的 x、y 坐标数组中选择最近参考线。                                       |
| `snapToAngles(angles, tolerance)`   | 输入和输出均为角度值，保留累计圈数。例如 `snapToAngles([90], 5)(448)` 返回 450。   |

容差包含边界。等距时优先取第一项，超出容差时保留输入值。锚点和参考线容差接受非负距离，包括正无穷。角度容差范围为 0 至 180 度。

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
