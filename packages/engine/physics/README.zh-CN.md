<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

# @one-touch/physics

[English](README.md) · 简体中文 · [文档](https://one-touch.ntnyq.dev/zh/) · [API 与示例](https://one-touch.ntnyq.dev/zh/packages/physics)

限制拖动范围、计算越界阻力、吸附到最近的目标，或在松手后计算惯性与回弹。此包无运行时依赖。二维运动可对两个轴分别采样。

运行 `pnpm add @one-touch/physics` 安装。

## 导出

以下成员可从 `@one-touch/physics` 或 `one-touch/physics` 导入。

- **函数** `clamp`、`createViewport`、`rubberband`、`snap`、`createDecay`、`createSpring`
- **类型** `DecayOptions`、`SpringOptions`、`MotionState`

## 示例

采样函数接收从松手开始经过的毫秒数。第一个示例让越界位置回到边界。第二个示例先计算惯性停止位置 198，再选出最近的吸附点 200。

```ts
import {
  clamp,
  createDecay,
  createSpring,
  rubberband,
  snap,
} from '@one-touch/physics'

const x = rubberband(120, 0, 100, 20) // 110
const target = clamp(x, 0, 100) // 100
const rebound = createSpring(x, target)
console.log(rebound(1000)) // { value: 100, velocity: 0, isDone: true }

const slide = createDecay(0, 1)
console.log(slide(1000).value) // 198
console.log(snap(slide(1000).value, [0, 100, 200])) // 200
```

## 运动单位

位置、边界、吸附目标和速度应与输入使用同一坐标系。从 CSS 像素转换到两倍分辨率的绘图缓冲区时，位置、速度和 `restSpeed` 都乘以 2。经过的毫秒数和衰减系数保持不变。

## 接入与升级

两个坐标轴使用同一个经过时间采样。暂停后恢复时，传入从松手到当前时刻的总毫秒数，保持结果与帧率无关。

[发布检查与兼容性](https://one-touch.ntnyq.dev/zh/develop/release)

## 视口运动

调用 `createViewport(size, maxScale)`，由 size 函数返回适配后的宽高（像素）。缩放范围为 1 到 maxScale。`getState()` 返回 { x, y, scale }，取消或布局变化后用 `restore` 恢复并约束位置。

`zoom(scale, pivot?, delta?)` 接受绝对倍率、相对视口中心的焦点和中心移动增量，后两项默认为零向量。`pan(delta, extent?)` 默认限制平移范围，传入正数可设置越界阻力范围。`release(velocity, points?)` 接受带方向的速度（像素/毫秒）和可选的 x、y 吸附点数组。越界时回弹到边界，范围内按惯性终点选择吸附点。传入松手后的累计毫秒数采样，直到 isDone 为真。再次触摸和卸载时调用 `interrupt()`，旧采样函数随即失效。

回弹期间再次按下时调用 `interrupt()`，随后用相同的弹性范围调用 `pan(delta, extent)`。零位移保留动画最后显示的位置，旧动画采样不会覆盖新拖动。
