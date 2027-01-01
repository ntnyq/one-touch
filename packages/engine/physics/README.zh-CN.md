<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/physics</h1>

<p align="center">模拟松手后的惯性运动、弹簧回弹和吸附。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/physics"><img src="https://img.shields.io/npm/v/@one-touch/physics.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/physics"><img src="https://img.shields.io/npm/dy/@one-touch/physics.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/physics">API 参考</a>
</p>

使用 Worklets 插件编译后，可在 UI 线程调用 `clamp`、`rubberband` 和 `snap`。 [React Native Reanimated](https://one-touch.ntnyq.dev/zh/packages/react-native-reanimated)

## 安装

```sh
pnpm add @one-touch/physics
```

## 用法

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

向采样函数传入松手后经过的毫秒数。速度单位为每毫秒移动的位置单位数。

## API

| 函数                          | 用途                           |
| ----------------------------- | ------------------------------ |
| `createDecay`、`createSpring` | 对惯性运动或弹簧运动采样       |
| `clamp`、`rubberband`         | 限制移动范围或在越界时施加阻力 |
| `snap`                        | 查找最近的吸附点               |
| `createViewport`              | 管理平移和缩放边界             |

## 缩放、旋转与吸附

`createTransformMapper(options?)` 接受 `TransformMappingOptions`。将 `onTransform` 的累计数据传入返回的函数，得到用于渲染的 `scale`、`rotation` 和 `origin`，原始事件与矩阵保持不变。

- 缩放结果为 `scale ** scaleSensitivity`，旋转结果为 `rotation * rotationSensitivity`。两种灵敏度均为有限非负数，默认 1。设为 0 分别固定倍率为 1、角度为 0。
- `snapAngles` 默认为空数组。按最短角距离吸附，每 360 度重复，保留累计圈数。等距时优先使用数组中靠前的角度。`snapTolerance` 默认 5 度，范围为 0 到 180 度，包含边界。
- `origin` 默认跟随当前触点中心，可传入固定的 `{ x, y }`。调用 `view.zoom(scale, { pivot, delta })` 前将坐标转换为相对内容中心的偏移。围绕视口中心缩放时可直接调用 `view.zoom(scale, { delta })`。

```ts
import { createTransformMapper } from '@one-touch/physics'

const map = createTransformMapper({
  scaleSensitivity: 0.5,
  snapAngles: [0, 90, 180, 270],
})
const display = map({ scale: 4, rotation: 448, center: { x: 20, y: 10 } })
console.log(display.scale, display.rotation) // 2, 450
```

## 预测停止位置与采样

`getDecayTarget(from, velocity, options?: DecayOptions)` 预测 `createDecay` 的停止位置。速度单位为坐标单位每毫秒。默认衰减率 `friction` 为每毫秒 0.005，停止速度 `restSpeed` 为每毫秒 0.01 个坐标单位。初始速率小于或等于停止速度时返回 `from`。

`createInertia(from, velocity, options?: InertiaOptions)` 接受相同的衰减参数，还可分别设置有限的下界 `min` 和上界 `max`。松手时已经越界，位置会回弹到越过的边界。否则，若提供非空的 `snapPoints`，先选择距预测位置最近的吸附点，等距时取首个，再将目标限制在边界内。未配置吸附且预测位置在范围内时沿用自由衰减。传入自松手起经过的毫秒数进行采样，直到 `isDone` 为 true。

```ts
import { createInertia, getDecayTarget } from '@one-touch/physics'

const sample = createInertia(120, 1.2, {
  min: 0,
  max: 600,
  snapPoints: [0, 200, 400, 600],
})
console.log(getDecayTarget(120, 1.2)) // 358
console.log(sample(2000)) // { value: 400, velocity: 0, isDone: true }
```

## 补间与二维弹簧

两个采样器均接收从开始时刻算起的毫秒数，时间须为非负有限数。可按任意顺序采样。

`createTween(from, to, options: TweenOptions)` 返回输出 `MotionState` 的采样器。必填的 `duration` 为非负有限毫秒数，零表示立即完成。默认线性插值。自定义缓动函数 `easing(t)` 应为纯函数，将 0 到 1 的进度映射为有限比例，并保持两个端点。自定义缓动的速度通过数值求导估算。到达或超过时长时返回精确目标值，速度为零。

`createSpring2D(from, to, options?: Spring2DOptions)` 接收 `MotionVector` 起止坐标。初速度 `velocity` 的单位为输入单位每毫秒，默认两轴均为零。两轴共用 `createSpring` 的频率和停止阈值。返回的位置 `value` 和速度 `velocity` 均为向量，两轴都停止后 `isDone` 才为真。

```ts
import { createTween, createSpring2D } from '@one-touch/physics'

const fade = createTween(0, 1, { duration: 200, easing: t => t * t })
console.log(fade(100).value) // 0.25
const spring = createSpring2D({ x: 0, y: 10 }, { x: 20, y: 30 })
console.log(spring(2000).value) // { x: 20, y: 30 }
```

## 松手运动与跟随

- `createSnap(points, options?)(position, velocity)` 复制非空目标列表。静止或速率低于 `SnapOptions.threshold`（默认 0.5 单位/毫秒）时选最近点。达到阈值时按 `projection`（默认 100 毫秒）预测位置，在运动方向前方选择最接近预测位置的点。前方没有目标时选择最近端点，等距时取列表中的首个目标。
- `createFriction(from, velocity, deceleration)` 使用恒定正减速度（单位/毫秒²）直到静止。`createBounce(from, velocity, options)` 从 `BounceOptions.min` 与 `max` 之间出发，两端点须不同。碰撞后保留 `restitution` 比例的速率（0 至 1，默认 0.5），降至 `restSpeed`（默认 0.01 单位/毫秒）或以下时停止。两个采样器都接收松手以来的累计毫秒数并返回 `MotionState`。
- `createFollow(from, halfLife)` 为每个轴保留独立状态。每次传入当前目标与**相邻帧间隔**（毫秒）。目标固定时，每经过一个正半衰期，距离缩短一半。

```ts
import { createFollow, createSnap } from '@one-touch/physics'

const target = createSnap([0, 100, 200])(10, 0.5)
const follow = createFollow(0, 50)
follow(target, 50) // 50
follow(target, 50) // 75
```

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
