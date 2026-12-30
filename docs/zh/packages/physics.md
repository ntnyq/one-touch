# @one-touch/physics

限制拖动范围、计算越界阻力、吸附到最近的目标，或在松手后计算惯性与回弹。此包无运行时依赖。二维运动可对两个轴分别采样。

## 导出

以下成员可从 `@one-touch/physics` 或 `one-touch/physics` 导入。

- **函数** `clamp`、`createViewport`、`rubberband`、`snap`、`createDecay`、`createSpring`
- **类型** `DecayOptions`、`SpringOptions`、`MotionState`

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

`zoom(scale, pivot?, delta?)` 接受绝对倍率、相对视口中心的焦点和中心移动增量，后两项默认为零向量。`pan(delta, extent?)` 默认限制平移范围，传入正数可设置越界阻力范围。`release(velocity, points?)` 接受带方向的速度（像素/毫秒）和可选的 x、y 吸附点数组。越界时回弹到边界，范围内按惯性终点选择吸附点。传入松手后的累计毫秒数采样，直到 isDone 为真。再次触摸和卸载时调用 `interrupt()`，旧采样函数随即失效。

回弹期间再次按下时调用 `interrupt()`，随后用相同的弹性范围调用 `pan(delta, extent)`。零位移保留动画最后显示的位置，旧动画采样不会覆盖新拖动。
