# @one-touch/recognizers

在 [Vue](vue.md) 和 [React](react.md) 中，更新回调会保留正在识别的手势。修改阈值会清空当前触点和计时任务。

[组合规则](../guide/composition.md)使用注册的插件名。例如 `createTap()` 负责 `tap`、`singleTap` 和 `doubleTap`，规则中填写 `tap` 即可统一处理这三个事件。

根入口的 `createGesture` 默认安装九个基础识别器。各事件均包含 `one-touch/core` 中 `GestureFrame` 的字段。

页面隐藏时调用 `cancel()`，中断连续手势并清除待确认的单击。H5 解绑调用 `reset()`，静默清理长按和单击定时器。组件卸载时调用 `destroy()`，复用组件时创建新实例。

识别器在初始化时校验并保存配置。创建管理器或调用 `updateOptions()` 时，无效配置会抛出 `RangeError`。更新失败时保留当前会话。调整已安装的识别器阈值请调用 `updateOptions()`。

- 距离、速度、移动容差、最长持续时间和激活阈值等比较参数接受非负数及正无穷。使用 `threshold: 0` 取消激活距离要求，使用 `threshold: Infinity` 阻止有限幅度的运动触发识别。
- 定时器延迟和 `doubleTap.interval` 须为非负有限数，`pressRepeat.interval` 须为正有限数。`multiTap` 和 `doubleTapPan` 的间隔仅用于比较时间戳，允许 `Infinity`。
- 捏合的 `minScale` 须为非负有限数，`maxScale` 须大于零且不小于 `minScale`，默认范围为 0 到 `Infinity`。变换的触点数上下限仅可取 1 或 2，且下限不得超过上限。
- `edgeSwipe.boundary` 接受任意有限坐标，包括负数。`multiTap.count` 须为正安全整数，`multiFingerSwipe.pointers` 须为至少 2 的安全整数。

## 导出

以下成员可从 `@one-touch/recognizers` 或 `one-touch/recognizers` 导入。

- **函数** `createBasicGesture`、`createDefaultPlugins`、`createDoubleTapPan`、`createEdgeSwipe`、`createLongPress`、`createLongPressPan`、`createMultiFingerSwipe`、`createMultiTap`、`createMultiTouch`、`createPan`、`createPinch`、`createPressRepeat`、`createRotate`、`createSwipe`、`createTap`、`createTransform`、`createTwoFingerPan`、`createTwoFingerTap`
- **类型** `GestureOptions`、`MotionEvent`、`PinchEvent`、`RotateEvent`、`TwoFingerPanEvent`、`TransformEvent`

`createDefaultPlugins(options?)` 返回按注册顺序排列的 9 个插件组成的只读元组。`createBasicGesture(options?)` 安装这些插件，再追加 `options.plugins` 中的插件。返回的管理器支持 `subscribe()` 订阅和 `extensions` 扩展。

按需注册的手势和默认手势使用相同的顶层配置。例如，`createBasicGesture({ plugins: [createLongPressPan()], longPressPan: { delay: 350 }, pan: { threshold: 12 } })` 将长按拖动的启动延迟设为 350 毫秒，将普通拖动的阈值设为 12 个坐标单位。

## API

| 手势                                 | 事件类型          | 数据                                                         |
| ------------------------------------ | ----------------- | ------------------------------------------------------------ |
| tap、singleTap、doubleTap、longPress | GestureFrame      | center、duration                                             |
| pan、swipe                           | MotionEvent       | delta、movement、velocity                                    |
| pinch                                | PinchEvent        | scale、deltaScale                                            |
| rotate                               | RotateEvent       | rotation、deltaRotation                                      |
| twoFingerPan                         | TwoFingerPanEvent | 双指中心的 delta、movement、velocity                         |
| transform                            | TransformEvent    | 位移、速度、缩放、旋转的全部字段，以及 translation 和 matrix |

详见[回调与阈值](../guide/api.md)。第二指加入时取消已开始的单指拖动。三种双指手势独立判定，可以同时触发。渲染复合变换时只应用 transform 的结果，避免重复计算位移。

## 示例

一次移动将两指间距扩大到原来的两倍，顺时针旋转 90°，并将中心移动 (15, 10)。

```ts
import { createBasicGesture } from 'one-touch/recognizers'

const gesture = createBasicGesture({
  pinch: { threshold: 0.02, minScale: 0.5, maxScale: 4 },
  rotate: { threshold: 3 },
  twoFingerPan: { threshold: 8 },
  onPinch: event => console.log(event.scale),
  onRotate: event => console.log(event.rotation),
  onTwoFingerPan: event => console.log(event.movement),
})
const start = [
  { id: 1, x: 0, y: 0 },
  { id: 2, x: 10, y: 0 },
]
const move = [
  { id: 1, x: 20, y: 0 },
  { id: 2, x: 20, y: 20 },
]
gesture.feed({
  type: 'start',
  timeStamp: 0,
  points: start,
  changedPoints: start,
})
gesture.feed({ type: 'move', timeStamp: 16, points: move, changedPoints: move })
gesture.destroy()
```

回放时沿用原阈值与监听器。长按和延迟点击匹配取决于事件订阅或组合规则。 详见[录制、回放与调试](devtools.md)。

## 进阶触摸手势

用 `createManager({ plugins: [...] })` 单独注册，或通过 `createGesture({ plugins: [...] })` 追加到默认预设。各识别器独立分派事件，同时监听普通拖动和进阶拖动时可用组合规则处理冲突。时间单位为毫秒，距离使用输入坐标，速度单位为坐标单位/ms。

| 工厂                     | 识别条件和默认值                                                                                                                                                     |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createMultiTap`         | 连续 `count = 3` 次点击后计数归零。每次 `maxDuration = 250`、`tolerance = 10`，相邻抬指间隔 `interval = 300`、距离上限 `distance = 24`                               |
| `createTwoFingerTap`     | 两指须同时在场，可先后抬起。从首指按下到末指抬起最多 250 ms，每指全程移动不超过 10，可配置 `maxDuration` 和 `tolerance`                                              |
| `createMultiFingerSwipe` | `pointers = 2`，至少两指。每指沿整体方向的投影须满足滑动阈值，分批抬指时保留已抬起触点的最终位置                                                                     |
| `createEdgeSwipe`        | `edge` 可取 `left`（默认）、`right`、`top`、`bottom`。起点须在边界坐标 `boundary = 0` 内侧的 `inset = 24` 范围内，向内位移须大于横向偏移。右侧和底部需传实际边界坐标 |
| `createPressRepeat`      | 按住 `delay = 500` 后首次触发，之后每 `interval = 100` 触发一次，间隔须为正。移动超过 `tolerance = 10`、抬指或中断时停止                                             |
| `createLongPressPan`     | 等待 `delay = 500`，期间允许移动 `tolerance = 10`，到时触发 Start，随后可自由拖动                                                                                    |
| `createDoubleTapPan`     | 第一次点击沿用 multiTap 的单次限制。从抬指到再次按下最多 300 ms、相距最多 24，第二次按下后移动达到 `threshold = 8` 时激活                                            |

两种滑动默认要求 `distance = 30`、`velocity = 0.3`、`maxDuration = 500`。点击和重复按压回调接收 `GestureFrame`，重复按压沿用最近的输入帧。滑动和拖动接收 `MotionEvent`。两种拖动依次发出带 Start 后缀的事件、同名更新事件和 End 或 Cancel 事件。

### 拖动排序与单手缩放

示例拖动第一行，每行高 40。抬指时提交新顺序，取消时保留原顺序。另一个实例在第二次按下后向上拖动放大，向下拖动缩小。

```ts
import { createManager } from 'one-touch/manager'
import { clamp } from 'one-touch/physics'
import { createDoubleTapPan, createLongPressPan } from 'one-touch/recognizers'

const rows = ['A', 'B', 'C']
const list = createManager({
  plugins: [createLongPressPan()],
  onLongPressPanEnd({ movement }) {
    const index = clamp(Math.round(movement.y / 40), 0, rows.length - 1)
    rows.splice(index, 0, ...rows.splice(0, 1))
  },
})

let scale = 1
let initial = 1
const image = createManager({
  plugins: [createDoubleTapPan()],
  onDoubleTapPanStart() {
    initial = scale
  },
  onDoubleTapPan({ movement }) {
    scale = clamp(initial * 2 ** (-movement.y / 150), 0.5, 8)
  },
  onDoubleTapPanCancel() {
    scale = initial
  },
})
```

## 阈值单位

`createBasicGesture({ mapPoint })` 使用映射后的单位计算位移、距离和阈值。例如，两个坐标轴都缩小一半后，拖动 16 px 才达到 8 的平移阈值。速度以映射后的坐标单位每毫秒表示。

## 接入与升级

使用默认集合之外的手势时，导入工厂函数并注册返回的插件。例如，`createBasicGesture({ plugins: [createPressRepeat()] })` 可启用重复按压事件。

[发布检查与兼容性](../develop/release.md)

## 拖动意图与速度

`pan.axis` 可选 `'auto'`（默认）、`'x'` 或 `'y'`。累计位移达到 `axisThreshold` 时比较两轴位移的绝对值，相等时选横轴。默认值 0 表示在达到 `threshold`（默认 8）时判断。初始主轴不匹配时，拖动退出本次竞争。两个阈值均满足后才触发 `panStart`。

`transform.shouldPreserveMotion` 默认为 `true`，触点变化时保留累计运动。设置为 `false` 后，触点变化时重新开始变换。

拖动事件的 `isIntentional` 为 `true`，`initialDirection` 记录首次判定的方向。自动模式下 `axis` 随累计位移更新。指定轴或设置 `shouldLockAxis: true` 时，主轴固定，`direction` 只取该轴上的帧间方向。`shouldLockAxis` 默认为 `false`。原始 `movement` 和 `delta` 保留两个分量。原生滚动仍由平台控制。

`MotionEvent.velocity` 和滑动判定沿用全程平均速度。`instantaneousVelocity` 为帧间速度，`speed` 为其大小，单位为坐标单位/ms。`direction` 表示帧间方向（`left`、`right`、`up`、`down` 或静止时的 `none`）。`releaseVelocity` 按帧间隔平滑，反向时重置对应分量。相邻两帧静止且间隔至少 60 ms 时归零。重复时间戳下瞬时速度为零，松手速度沿用上次估计。

`createManager` 和根入口 `createGesture` 返回的管理器支持 `disable('pan')` 和 `enable('pan')`。参数为已注册的插件名，例如 `tap` 同时控制三种点击事件。改变启用状态会取消整个当前会话，清理所有待执行任务，并从下次按下生效。重复设置相同的插件状态会保留会话。`pause()` 和 `resume()` 分别等同于无参数的 `disable()` 和 `enable()`，保留单独禁用的插件。

`gesture.updateOptions({ pan: { threshold: 12 } })` 按已注册的识别器名称更新配置。普通对象按字段浅合并，例如原有的 `pan.axis` 会保留。注册 `tap` 后可用 `doubleTap` 更新双击条件。插件列表、组合规则、回调、时钟和坐标映射在创建时指定。通过 `subscribe()` 增减订阅。

字段值变化时，管理器取消当前会话，清除待确认的单击、长按等任务，下次按下时使用新配置。空更新和相同值保留会话。订阅、暂停状态和单独禁用的插件保持不变。管理器重新执行所有插件的 `setup`，更新后请从 `gesture.extensions` 重新读取扩展。

## 触点数量变化

默认预设已安装 `createMultiTouch`，名称为 `multiTouch`。触点数从不足两个变为至少两个时触发 `multiTouchStart`，降至两个以下或取消时触发 `multiTouchEnd`。两者均传递当前 `GestureFrame`，无需移动。两指增加到三指时保持当前状态。

带 `isHandoff` 标记的起始帧可继续拖动、滑动和复合变换。点击、双击、连击、双指点击、边缘滑动和长按需要真实按下。自定义按压插件遇到该标记时应忽略本次会话。

抬指时，`points` 保留仍按下的触点，`changedPoints` 传入已抬起触点的最终坐标。复合变换先按原触点 ID 计算最后一段位移，再以剩余触点为基准。渲染时在 `onTransform` 和 `onTransformEnd` 中都应用累计矩阵。已激活的双指缩放、旋转和平移也会在结束事件中计入最后一段变化。换指时重新建立基准。
