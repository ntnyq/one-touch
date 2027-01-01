# @one-touch/physics

限制拖动范围、计算越界阻力、吸附到最近的目标，或在松手后计算惯性与回弹。此包无运行时依赖。二维运动可对两个轴分别采样。

使用 Worklets 插件编译后，可在 UI 线程调用 `clamp`、`rubberband` 和 `snap`。 [React Native Reanimated](react-native-reanimated.md)

## 导出

以下成员可从 `@one-touch/physics` 或 `one-touch/physics` 导入。

- **函数** [`clamp`](../api/viewport.md#clamp)、[`createTransformMapper`](../api/viewport.md#create-transform-mapper)、[`createViewport`](../api/viewport.md#create-viewport)、[`rubberband`](../api/viewport.md#rubberband)、[`snap`](../api/viewport.md#snap)、[`createDecay`](../api/physics.md#create-decay)、[`createSpring`](../api/spring.md#create-spring)、[`createInertia`](../api/physics.md#create-inertia)、[`getDecayTarget`](../api/physics.md#get-decay-target)、[`createTween`](../api/spring.md#create-tween)、[`createSpring2D`](../api/spring.md#create-spring2-d)、[`createSnap`](../api/viewport.md#create-snap)、[`createFriction`](../api/physics.md#create-friction)、[`createBounce`](../api/physics.md#create-bounce)、[`createFollow`](../api/spring.md#create-follow)
- **类型** [`DecayOptions`](../api/physics.md#decay-options)、[`SpringOptions`](../api/spring.md#spring-options)、[`MotionState`](../api/physics.md#motion-state)、[`TransformMappingOptions`](../api/viewport.md#transform-mapping-options)、[`InertiaOptions`](../api/physics.md#inertia-options)、[`TweenOptions`](../api/spring.md#tween-options)、[`Spring2DOptions`](../api/spring.md#spring2-d-options)、[`MotionVector`](../api/spring.md#motion-vector)、[`SnapOptions`](../api/viewport.md#snap-options)、[`BounceOptions`](../api/physics.md#bounce-options)

## API

| 函数                                    | 返回值                                                                                                                  |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `clamp(value, min, max)`                | 将位置限制在闭区间内。`clamp(120, 0, 100)` 返回 100。                                                                   |
| `rubberband(value, min, max, extent)`   | 区间内保持原值。向任一侧越界时压缩偏移量，显示偏移的绝对值逐渐趋近于 `extent`。`rubberband(120, 0, 100, 20)` 返回 110。 |
| `snap(value, points)`                   | 从只读数值数组中取最近的目标。等距时取靠前的一项，因此 `snap(5, [10, 0])` 返回 10。                                     |
| `createDecay(from, velocity, options?)` | 返回惯性采样函数。位置从 `from` 开始，初速度为带方向的 `velocity`，速度按指数衰减。                                     |
| `createSpring(from, to, options?)`      | 返回临界阻尼弹簧的采样函数，位置从 `from` 向目标 `to` 运动。                                                            |

### 运动采样

两个工厂函数均返回 `(time: number) => MotionState`。传入松手后经过的毫秒数。例如，在第 16 毫秒和第 32 毫秒分别调用 `sample(16)` 和 `sample(32)`。应用负责调度动画帧，跳帧不会改变最终位置。

| 只读字段   | 类型      | 含义                            |
| ---------- | --------- | ------------------------------- |
| `value`    | `number`  | 位置，沿用输入坐标的单位        |
| `velocity` | `number`  | 有符号速度，单位为坐标单位/毫秒 |
| `isDone`   | `boolean` | 为真时速度归零，可停止采样      |

### 配置

以下字段均可省略。

| 类型            | 字段           | 默认值 | 含义                              |
| --------------- | -------------- | ------ | --------------------------------- |
| `DecayOptions`  | `friction`     | 0.005  | 指数衰减率，单位为毫秒的倒数      |
| `DecayOptions`  | `restSpeed`    | 0.01   | 停止速度，单位为坐标单位/毫秒     |
| `SpringOptions` | `velocity`     | 0      | 有符号初速度，单位为坐标单位/毫秒 |
| `SpringOptions` | `frequency`    | 0.02   | 角频率，单位为弧度/毫秒           |
| `SpringOptions` | `restSpeed`    | 0.01   | 速度容差，单位为坐标单位/毫秒     |
| `SpringOptions` | `restDistance` | 0.1    | 距离容差，沿用输入坐标的单位      |

惯性运动在速度绝对值降至 `restSpeed` 时停止。若初速度绝对值已小于或等于该阈值，位置保持在 `from`。弹簧结合距离和速度判断是否停止，停止后位置精确落在 `to`。

所有数值须有限，边界须满足 `min <= max`，吸附点至少有一个，采样时间须非负。`extent`、`friction`、`frequency`、`restSpeed` 和 `restDistance` 须为正数。参数无效时抛出 `RangeError`。

## 示例

浏览器中，拖动时根据原始位置计算越界阻力。越界松手时，从显示位置开始回弹。在范围内松手时，启用惯性并在抵达边界时停止。新触点按下或组件卸载时，调用返回的函数取消动画。

```ts
import { clamp, createDecay, createSpring, rubberband } from 'one-touch/physics'

export function release(
  raw: number,
  velocity: number,
  render: (x: number) => void,
) {
  const x = rubberband(raw, 0, 300, 80)
  const target = clamp(x, 0, 300)
  const inside = x === target
  const sample = inside ? createDecay(x, velocity) : createSpring(x, target)
  const start = performance.now()
  let id = requestAnimationFrame(tick)

  function tick(now: number) {
    const { value, isDone } = sample(Math.max(0, now - start))
    const position = inside ? clamp(value, 0, 300) : value
    render(position)
    if (!isDone && position === value) id = requestAnimationFrame(tick)
  }
  return () => cancelAnimationFrame(id)
}
```

## 运动单位

位置、边界、吸附目标和速度应与输入使用同一坐标系。从 CSS 像素转换到两倍分辨率的绘图缓冲区时，位置、速度和 `restSpeed` 都乘以 2。经过的毫秒数和衰减系数保持不变。

## 接入与升级

两个坐标轴使用同一个经过时间采样。暂停后恢复时，传入从松手到当前时刻的总毫秒数，保持结果与帧率无关。

[发布检查与兼容性](../develop/release.md)

## 视口运动

调用 `createViewport(size, maxScale)`，由 size 函数返回适配后的宽高（像素）。缩放范围为 1 到 maxScale。`getState()` 返回 { x, y, scale }，取消或布局变化后用 `restore` 恢复并约束位置。

`zoom(scale, options?)` 先应用像素位移 `options.delta`，再围绕焦点 `options.pivot` 缩放。焦点用相对视口中心的像素偏移表示。位移默认为零，焦点默认为视口中心。绝对倍率限制在 1 到 `maxScale` 之间，缩放后按内容边界限制平移范围。`pan(delta, extent?)` 默认限制平移范围，传入正数可设置越界阻力范围。`release(velocity, points?)` 接受带方向的速度（像素/毫秒）和可选的 x、y 吸附点数组。越界时回弹到边界，范围内按惯性终点选择吸附点。传入松手后的累计毫秒数采样，直到 isDone 为真。再次触摸和卸载时调用 `interrupt()`，旧采样函数随即失效。

回弹期间再次按下时调用 `interrupt()`，随后用相同的弹性范围调用 `pan(delta, extent)`。零位移保留动画最后显示的位置，旧动画采样不会覆盖新拖动。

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
import { createInertia, getDecayTarget } from 'one-touch/physics'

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
