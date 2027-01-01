<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/interactions</h1>

<p align="center">调整矩形尺寸、计算边缘滚动速度和管理放置目标。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/interactions"><img src="https://img.shields.io/npm/v/@one-touch/interactions.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/interactions"><img src="https://img.shields.io/npm/dy/@one-touch/interactions.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/interactions">API 参考</a>
</p>

## 安装

```sh
pnpm add @one-touch/interactions
```

## 用法

```ts
import { createResize } from '@one-touch/interactions'

const resize = createResize({ edges: { right: true } })
const start = { x: 0, y: 0, width: 100, height: 50 }
const { rect } = resize(start, { x: 20, y: 0 })
console.log(rect.width) // 120
```

也可从 `one-touch/interactions` 导入。向 `createResize` 返回的函数传入起始矩形和累计位移。用 `bounds` 限制范围，用 `grid` 设置尺寸步长。

`createEdgeVelocity()(30, 200)` 返回每秒 −200 个坐标单位。输入为局部位置和可见长度。

用 `createDropzone` 创建放置控制器，通过 `register` 注册目标。拖动时调用 `update(item, pointer, rect)`，释放时调用 `drop()`，中断时调用 `cancel()`，卸载时调用 `destroy()`。

## 移动与旋转

`createMove(options?: MoveOptions)` 返回的函数每次都接收同一个初始矩形和累计位移。`grid.x` 和 `grid.y` 指定左上角相对于原点 (0, 0) 的吸附步长，省略或设为零可关闭对应轴的吸附。可选的 `bounds` 必须容纳初始矩形，边界限制优先于网格。用 `rect` 渲染结果，用 `deltaRect` 读取相对于 `initialRect` 的实际变化，宽高保持不变。

`createRotate(options: RotateOptions)` 固定旋转中心 `center`。将相邻两次采样的位置传给 `rotate(previous, current, rawRotation = 0)`。`deltaRotation` 为最短角度差，顺时针为正，任一点与中心重合时为零。下一次调用传入返回的 `rawRotation`，以保留累计圈数。渲染使用 `rotation`，它会吸附到 `snapAngles` 中最近的等效方向。`snapTolerance` 取值为 0° 至 180°，默认 5°，包含边界。省略角度列表可关闭吸附。

```ts
import { createMove, createRotate } from '@one-touch/interactions'

const move = createMove({
  bounds: { x: 0, y: 0, width: 800, height: 600 },
  grid: { x: 10, y: 10 },
})
const start = { x: 20, y: 30, width: 100, height: 80 }
console.log(move(start, { x: 126, y: 83 }).rect) // { x: 150, y: 110, width: 100, height: 80 }

const rotate = createRotate({ center: { x: 0, y: 0 }, snapAngles: [90] })
const first = rotate({ x: 1, y: 0 }, { x: 0, y: 1 }, -3)
console.log(first.rawRotation, first.rotation) // 87, 90
const next = rotate({ x: 0, y: 1 }, { x: -1, y: 0 }, first.rawRotation)
console.log(next.rotation) // 177
```

## 框选、参考线吸附与排序

矩形使用同一坐标系，可携带 ID 等附加字段。框选和排序保留原对象引用和原数组顺序。

- `createSelection(options?: SelectionOptions)(start, end, items)` 支持任意拖动方向，返回规范化的矩形 `rect` 和按输入顺序排列的 `selected`。默认要求相交面积大于零。设置 `contain: true` 后要求完整包含，允许边界重合。
- `createAlignment(options?: AlignmentOptions)(rect, targets)` 分别在两轴比较边缘和中心。参考矩形需排除移动对象。`tolerance` 为非负有限数，默认 5 个局部单位。选取容差内绝对值最小的修正量，等距时优先取靠前的目标。返回吸附后的 `rect`、修正量 `delta` 和参考线坐标 `guides`，未吸附的轴对应 `undefined`。
- `createSortable(options?: SortableOptions)(items, fromIndex, pointer)` 接收从零开始的有效索引。矩形默认从上到下排列，启用 `horizontal: true` 时从左到右排列。依次比较其余项目的中心，指针到达中心时插入该项之后。返回原索引 `fromIndex`、最终索引 `toIndex` 和新数组 `items`。

```ts
import {
  createSelection,
  createAlignment,
  createSortable,
} from '@one-touch/interactions'

const a = { x: 0, y: 0, width: 10, height: 10 }
const b = { ...a, y: 12 }
const pointer = { x: 10, y: 17 }
console.log(createSelection()(pointer, a, [a, b]).selected.length) // 2
console.log(createAlignment()(a, [b]).guides.y) // 12
console.log(createSortable()([a, b], 0, pointer).toIndex) // 1
```

## 编辑与控件

- `createLasso(vertices)(items)` 按输入顺序选出中心位于轮廓内部或边界的矩形。`createGroupTransform(items, pivot)(center, scale, rotation)` 按新中心、累计正缩放倍数和顺时针角度变换原始矩形。绘制使用 `matrix`，轴对齐包围盒保存在 `rects` 中。
- `createReorder()(items, fromIndex, pointer)` 将源项与指针命中的首个网格项交换。指针落在间隙时顺序不变。结果包含 `items`、`fromIndex` 和 `toIndex`。
- `createPathDrag(vertices)(pointer, grabOffset?)` 先减去初始偏移（按下点减去手柄位置），再投影到非空路径的最近线段。
- `createJoystick({ radius, deadZone })(center, pointer)` 返回向量 `vector`、顺时针角度 `angle` 和 0 至 1 的强度 `strength`。`JoystickOptions` 中的死区半径默认为零，须小于正半径。
- `createRange({ min, max, step })` 将限制在 0 至 1 的轨道进度映射为单值或有序数对。`RangeOptions.step` 默认为零，表示连续调整。步长以 min 为起点，进度为 1 时取 max。双滑块需传入索引 0 或 1，两者相遇时停止。
- `createAutoScroll(options?)(viewport, pointer, deltaMs)` 对两轴使用 `EdgeScrollOptions`。视口和指针使用同一坐标系，每帧应用一次返回的滚动增量。传入 null 返回零位移，松手或取消时停止调度。DOM 包的同名函数自行调度浏览器动画帧。

```ts
import { createRange, createAutoScroll } from '@one-touch/interactions'

const move = createRange({ min: 0, max: 100, step: 5 })
move([20, 80], 0.92, 0) // [80, 80]
const frame = { x: 10, y: 20, width: 200, height: 200 }
createAutoScroll()(frame, { x: 10, y: 120 }, 10) // { x: -8, y: 0 }
```

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
