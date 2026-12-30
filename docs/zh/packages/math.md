# @one-touch/math

在 [Vue](vue.md) 或 [React](react.md) 的 `onTransform` 回调中，使用 `event.matrix` 更新元素。每个元素单独保存初始矩阵，避免重复应用累计变换。

编写[自定义识别器](../guide/composition.md)时，可用 `getDistance(start, frame.center)` 判断位移是否达到阈值。调用 `getAngle` 前按触点 ID 匹配端点，交换端点会改变方向。

通过 `one-touch/math` 独立计算几何数据。`Point` 的 x 和 y 为数值，分别向右、向下递增。

平台处理器保留视口坐标的小数部分。若元素左上角位于 (100, 60)，触点 (112.5, 80) 对应元素内的 (12.5, 20)。在计算中心或矩阵前，对所有触点应用同一坐标转换。

## 导出

以下成员可从 `@one-touch/math` 或 `one-touch/math` 导入。

- **函数** `getAngle`、`getCenter`、`composeTransform`、`createCanvasMapper`、`getDistance`
- **类型** `Matrix`、`Point`

以下成员仅由 `@one-touch/math` 导出。

- **常量** `TURN_DEGREES`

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
