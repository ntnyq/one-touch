# @one-touch/recognizers

在 [Vue](vue.md) 和 [React](react.md) 中，更新回调会保留正在识别的手势。修改阈值会清空当前触点和计时任务。

[组合规则](../guide/composition.md)使用注册的插件名。例如 `createTap()` 负责 `tap`、`singleTap` 和 `doubleTap`，规则中填写 `tap` 即可统一处理这三个事件。

根入口的 `createGesture` 默认安装九个基础识别器。各事件均包含 `one-touch/core` 中 `GestureFrame` 的字段。

页面隐藏时调用 `cancel()`，中断连续手势并清除待确认的单击。H5 解绑调用 `reset()`，静默清理长按和单击定时器。组件卸载时调用 `destroy()`，复用组件时创建新实例。

识别器在初始化时校验并保存配置。创建管理器或调用 `updateOptions()` 时，无效配置会抛出 `RangeError`。更新失败时保留当前会话。调整已安装的识别器阈值请调用 `updateOptions()`。

- 距离、速度、移动容差、最长持续时间和激活阈值等比较参数接受非负数及正无穷。使用 `threshold: 0` 取消激活距离要求，使用 `threshold: Infinity` 阻止有限幅度的运动触发识别。
- 定时器延迟和 `doubleTap.interval` 须为非负有限数，`pressRepeat.interval` 须为正有限数。`multiTap` 和 `doubleTapPan` 的间隔仅用于比较时间戳，允许 `Infinity`。
- 捏合的 `minScale` 须为非负有限数，`maxScale` 须大于零且不小于 `minScale`，默认范围为 0 到 `Infinity`。变换的触点数上下限仅可取 1 或 2，且下限不得超过上限。
- `edgeSwipe.boundary` 接受任意有限坐标，包括负数。`multiTap.count` 须为正安全整数，`multiFingerLongPress.pointers`、`multiFingerTap.pointers`、`multiFingerPan.pointers`、`multiFingerSwipe.pointers` 须为至少 2 的安全整数。

内置识别器通过 `meta.tags` 标记手势类别。可配置的识别器声明 `defaults`，并在安装时通过 `resolveOptions` 校验参数。例如，在 `createManager({ plugins: [createPinch({ minScale: 0.5, maxScale: 3 })], options: { pinch: { threshold: 0.1 } } })` 中，缩放阈值为 0.1，缩放范围仍为 0.5 到 3。

设置 `touchAction: 'compute'` 后，DOM 绑定按已启用的识别器推导滚动和缩放策略。横向拖动可用 `only: ['pan']` 和 `pan: { axis: 'x' }` 保留纵向滚动和页面双指缩放。省略 `touchAction` 保留现有 CSS，显式 CSS 值优先。

## 导出

以下成员可从 `@one-touch/recognizers` 或 `one-touch/recognizers` 导入。

- **函数** [`createBasicGesture`](../api/basic.md#create-basic-gesture)、[`createCircle`](../api/recognizers-path.md#create-circle)、[`createPathGesture`](../api/recognizers-path.md#create-path-gesture)、[`createDefaultPlugins`](../api/basic.md#create-default-plugins)、[`createDoubleTapPan`](../api/recognizers-press.md#create-double-tap-pan)、[`createEdgePan`](../api/recognizers-pan.md#create-edge-pan)、[`createFlick`](../api/recognizers-pan.md#create-flick)、[`createForcePress`](../api/recognizers-press.md#create-force-press)、[`createMultiFingerMultiTap`](../api/recognizers-multiple.md#create-multi-finger-multi-tap)、[`createPanHold`](../api/recognizers-pan.md#create-pan-hold)、[`createEdgeSwipe`](../api/recognizers-pan.md#create-edge-swipe)、[`createLongPress`](../api/recognizers-press.md#create-long-press)、[`createLongPressPan`](../api/recognizers-press.md#create-long-press-pan)、[`createLongPressZoom`](../api/recognizers-press.md#create-long-press-zoom)、[`createMultiFingerTransform`](../api/recognizers-multiple.md#create-multi-finger-transform)、[`createMultiFingerLongPress`](../api/recognizers-multiple.md#create-multi-finger-long-press)、[`createMultiFingerPan`](../api/recognizers-multiple.md#create-multi-finger-pan)、[`createMultiFingerSwipe`](../api/recognizers-multiple.md#create-multi-finger-swipe)、[`createMultiFingerTap`](../api/recognizers-multiple.md#create-multi-finger-tap)、[`createMultiTap`](../api/recognizers-press.md#create-multi-tap)、[`createMultiTouch`](../api/recognizers-multiple.md#create-multi-touch)、[`createPan`](../api/recognizers-pan.md#create-pan)、[`createPinch`](../api/recognizers-transform.md#create-pinch)、[`createPressRepeat`](../api/recognizers-press.md#create-press-repeat)、[`createRotate`](../api/recognizers-transform.md#create-rotate)、[`createSwipe`](../api/recognizers-pan.md#create-swipe)、[`createTap`](../api/recognizers-press.md#create-tap)、[`createTransform`](../api/recognizers-transform.md#create-transform)、[`createTwoFingerPan`](../api/recognizers-transform.md#create-two-finger-pan)、[`createTwoFingerTap`](../api/recognizers-transform.md#create-two-finger-tap)
- **类型** [`GestureOptions`](../api/basic.md#gesture-options)、[`MotionEvent`](../api/motion-events.md#motion-event)、[`PinchEvent`](../api/motion-events.md#pinch-event)、[`RotateEvent`](../api/motion-events.md#rotate-event)、[`TwoFingerPanEvent`](../api/motion-events.md#two-finger-pan-event)、[`TransformEvent`](../api/motion-events.md#transform-event)

`createDefaultPlugins(options?)` 返回只读元组，前面是选中的内置插件，后续项按 `options.plugins` 的顺序排列。`createBasicGesture(options?)` 安装这些插件，再追加 `options.plugins` 中的插件。返回的管理器支持 `subscribe()` 订阅和 `extensions` 扩展。

默认手势使用顶层配置，按需注册的手势使用 `options`。例如，`createBasicGesture({ plugins: [createLongPressPan()], options: { longPressPan: { delay: 350 } }, pan: { threshold: 12 } })` 将长按拖动的启动延迟设为 350 毫秒，将普通拖动的阈值设为 12 个坐标单位。

通过 `createBasicGesture({ plugins: [counter] })` 追加局部插件后，预设会推导插件配置、事件回调和实例扩展。内置识别器的事件帧保留原生输入类型。

## API

| 手势                                 | 事件类型          | 数据                                                         |
| ------------------------------------ | ----------------- | ------------------------------------------------------------ |
| tap、singleTap、doubleTap、longPress | GestureFrame      | center、duration                                             |
| pan、swipe                           | MotionEvent       | delta、movement、velocity                                    |
| pinch                                | PinchEvent        | scale、deltaScale                                            |
| rotate                               | RotateEvent       | rotation、deltaRotation                                      |
| twoFingerPan                         | TwoFingerPanEvent | 双指中心的 delta、movement、velocity                         |
| transform                            | TransformEvent    | 位移、速度、缩放、旋转的全部字段，以及 translation 和 matrix |

详见[回调与阈值](../guide/api.md)。默认情况下，第二指加入时取消已开始的单指拖动。三种双指手势独立判定，可以同时触发。渲染复合变换时只应用 transform 的结果，避免重复计算位移。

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

| 工厂                         | 识别条件和默认值                                                                                                                                                     |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createMultiTap`             | 连续 `count = 3` 次点击后计数归零。每次 `maxDuration = 250`、`tolerance = 10`，相邻抬指间隔 `interval = 300`、距离上限 `distance = 24`                               |
| `createTwoFingerTap`         | 两指须同时在场，可先后抬起。从首指按下到末指抬起最多 250 ms，每指全程移动不超过 10，可配置 `maxDuration` 和 `tolerance`                                              |
| `createMultiFingerLongPress` | 触点数默认为 `pointers = 2`。触点到齐后计时 `delay = 500` 毫秒，每指相对按下位置的位移不得超过 `tolerance = 10`。                                                    |
| `createMultiFingerTap`       | `pointers = 2`，所有触点须同时在场。从首指按下到末指抬起最多 `maxDuration = 250` ms，每指相对起点的位移不得超过 `tolerance = 10`。                                   |
| `createMultiFingerPan`       | `pointers = 2`，以触点到齐时的中心为起点，中心位移达到 `threshold = 8` 时开始拖动。                                                                                  |
| `createMultiFingerSwipe`     | `pointers = 2`，至少两指。每指沿整体方向的投影须满足滑动阈值，分批抬指时保留已抬起触点的最终位置                                                                     |
| `createEdgeSwipe`            | `edge` 可取 `left`（默认）、`right`、`top`、`bottom`。起点须在边界坐标 `boundary = 0` 内侧的 `inset = 24` 范围内，向内位移须大于横向偏移。右侧和底部需传实际边界坐标 |
| `createPressRepeat`          | 按住 `delay = 500` 后首次触发，之后每 `interval = 100` 触发一次，间隔须为正。移动超过 `tolerance = 10`、抬指或中断时停止                                             |
| `createLongPressPan`         | 等待 `delay = 500`，期间允许移动 `tolerance = 10`，到时触发 Start，随后可自由拖动                                                                                    |
| `createDoubleTapPan`         | 第一次点击沿用 multiTap 的单次限制。从抬指到再次按下最多 300 ms、相距最多 24，第二次按下后移动达到 `threshold = 8` 时激活                                            |

两种滑动默认要求 `distance = 30`、`velocity = 0.3`、`maxDuration = 500`。点击和重复按压回调接收 `GestureFrame`，重复按压沿用最近的输入帧。滑动和拖动接收 `MotionEvent`。拖动依次发出带 Start 后缀的事件、同名更新事件和 End 或 Cancel 事件。

### 三指点击、长按与拖动

触点可以先后按下。`pointers` 指同时在场的触点数，`multiTap.count` 指连续点击次数。点击按每指相对按下位置的位移判断，拖动从触点到齐时的中心开始计算。因此，即使点击容差小于拖动阈值，两者也可能同时触发。下例使用 `createRaceRule`，三种手势中最先发出事件的手势胜出。

```ts
import { createGesture } from 'one-touch'
import { createRaceRule } from 'one-touch/manager'
import {
  createMultiFingerLongPress,
  createMultiFingerPan,
  createMultiFingerTap,
} from 'one-touch/recognizers'

const gesture = createGesture({
  plugins: [
    createMultiFingerTap({ pointers: 3, tolerance: 4 }),
    createMultiFingerLongPress({ pointers: 3, tolerance: 4 }),
    createMultiFingerPan({ pointers: 3 }),
  ],
  rules: [
    createRaceRule('multiFingerTap', 'multiFingerPan', 'multiFingerLongPress'),
  ],
  onMultiFingerLongPress: frame => console.log(frame.center),
  onMultiFingerTap: frame => console.log(frame.duration),
  onMultiFingerPanStart: event => console.log(event.center),
  onMultiFingerPan: event => console.log(event.movement),
  onMultiFingerPanEnd: event => console.log(event.movement),
  onMultiFingerPanCancel: () => console.log('cancel'),
})
```

长按到时触发一次 `multiFingerLongPress`，传递最新的 `GestureFrame`。提前抬指、增加或替换触点、移动超限及系统中断都会取消计时。

默认情况下，长按会抑制本轮的 `multiFingerTap` 和 `twoFingerTap`。这种抑制仅在长按和对应的点击识别器都未加入组合规则时生效。显式分组后，各识别器独立保存状态。如果只将点击和拖动放在同一竞争组，长按后仍可能触发点击。

点击在最后一指抬起时触发。拖动在首指抬起时结束，最终位移计入 `changedPoints` 中的抬指坐标。增加触点、替换触点或系统中断会取消已激活的拖动。触点顺序变化不影响识别。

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

`createManager` 和根入口 `createGesture` 返回的管理器支持 `disable('pan')` 和 `enable('pan')`。参数为已注册的插件名，例如 `tap` 同时控制三种点击事件。改变启用状态会取消整个当前会话，清理所有待执行任务，并从下次按下生效。重复设置相同的插件状态会保留会话。无参调用 `disable()` 禁用全部输入。调用 `enable()` 后接受新的按下事件，单独禁用的插件仍保持禁用。

`gesture.updateOptions({ pan: { threshold: 12 } })` 按已注册的识别器名称更新配置。普通对象按字段浅合并，例如原有的 `pan.axis` 会保留。注册 `tap` 后，调用 `updateOptions({ tap: { doubleTap: { distance: 16 } } })` 更新双击距离并保留原有间隔。插件列表、组合规则、回调、时钟和坐标映射在创建时指定。通过 `subscribe()` 增减订阅。

字段值变化时，管理器取消当前会话，清除待确认的单击、长按等任务，下次按下时使用新配置。空更新和相同值保留会话。订阅、暂停状态和单独禁用的插件保持不变。管理器重新执行所有插件的 `setup`，更新后请从 `gesture.extensions` 重新读取扩展。

## 触点数量变化

默认预设已安装 `createMultiTouch`，名称为 `multiTouch`。触点数从不足两个变为至少两个时触发 `multiTouchStart`，降至两个以下或取消时触发 `multiTouchEnd`。两者均传递当前 `GestureFrame`，无需移动。两指增加到三指时保持当前状态。

带 `isHandoff` 标记的起始帧可继续拖动、滑动和复合变换。点击、双击、连击、双指点击、边缘滑动和长按需要真实按下。自定义按压插件遇到该标记时应忽略本次会话。

抬指时，`points` 保留仍按下的触点，`changedPoints` 传入已抬起触点的最终坐标。复合变换先按原触点 ID 计算最后一段位移，再以剩余触点为基准。渲染时在 `onTransform` 和 `onTransformEnd` 中都应用累计矩阵。已激活的双指缩放、旋转和平移也会在结束事件中计入最后一段变化。换指时重新建立基准。

## 滑动与进阶手势

`swipe.direction` 可取 `left`、`right`、`up`、`down`，默认不限。`axis` 可取 `auto`（默认）、`x`、`y`。松手时按累计位移判断，横纵位移绝对值相等时选横轴。`maxAngle` 为偏离主轴的最大角度，取 0 到 45 度，默认 45 度。所有条件须同时满足。`minDuration` 默认 0 ms，不得超过 `maxDuration`，实际时长须大于零。

`twoFingerTap` 和 `multiFinger*` 支持 `maxPressInterval`，限制首指到末指按下的时间差。双指点击、多指点击、多指连续点击和多指滑动还支持 `maxReleaseInterval`，限制首指到末指抬起的时间差。两项均以毫秒为单位，包含边界，默认为 `Infinity`。

从 `@one-touch/recognizers` 按需导入 `createEdgePan`、`createFlick`、`createForcePress`、`createMultiFingerMultiTap`、`createPanHold`，通过 `plugins` 注册。默认预设保持 9 个插件。

| 工厂                        | 参数与事件                                                                                                                                                                                                                           |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `createFlick`               | 松手时 `releaseVelocity` 的模大于零且达到 `velocity`（默认 0.5 坐标单位/ms）时触发 `onFlick`，无最短距离要求。                                                                                                                       |
| `createEdgePan`             | 默认 `edge: 'left'`、`boundary: 0`、`inset: 24`、`threshold: 8`。从边缘带向内移动达到阈值且超过横向偏移后触发 `onEdgePanStart`、`onEdgePan`，随后触发 `onEdgePanEnd` 或 `onEdgePanCancel`。右侧和底部须提供实际边界。                |
| `createPanHold`             | 拖动达到 `threshold: 8` 后停留 `delay: 500` ms 触发一次 `onPanHold`。离开半径 `tolerance: 4` 后从新位置重新计时。                                                                                                                    |
| `createForcePress`          | 单指压力首次达到 `pressure: 0.75` 时触发 `onForcePress`。阈值大于 0 且不超过 1。缺少压力的输入不触发。                                                                                                                               |
| `createMultiFingerMultiTap` | 默认 `pointers: 2`、`count: 2`。每次点击最多 250 ms，每指容差 10，可配置 `maxDuration`、`tolerance`。相邻两次末指抬起间隔不超过 `interval: 300` ms，最终触点中心距离不超过 `distance: 24`。触发 `onMultiFingerMultiTap` 后重新计数。 |

前三项回调接收 `MotionEvent`，后两项接收 `GestureFrame`。

## 拖动、点击与滑动参数

- `pan.threshold` 默认按直线距离判断，默认值为 8。传入 `[x, y]` 时，按主轴分量的绝对值与对应阈值比较。横纵位移相等时选横轴。`doubleTapPan.threshold` 也支持这两种写法。
- `pan.axisAngle` 限制首次判定时偏离主轴的角度，范围为 0 到 45 度，默认 45 度。超过角度限制时退出本次识别。`activationDelay` 默认 0 ms，延迟结束后仍须有满足条件的移动才会激活。
- `pan.maxPointers` 默认为 1，须为正安全整数。允许多指时按首指计算中心与位移。触点超限或首指先于其他手指离开会取消已激活的拖动。
- `pan.resumeAfterMultiTouch` 默认为 `false`。开启后，触点从多个减少到一个时，若原拖动已中断，剩余手指从当前位置重新计算位移、速度、方向和激活延迟。下一次满足阈值的移动依次触发 `panStart` 和 `pan`。若 `maxPointers` 允许原主指继续拖动，则沿用原起点。取消后继续拖动还需设置顶层 `pointerCancel: 'contact'`。
- `pan.filterTaps` 默认关闭。开启后，移动距离须严格超过共享的 `tap.tolerance` 才开始拖动。未共享点击状态时使用 10。`pan.velocityWindow` 仅控制拖动松手速度的平滑时间，默认 60 ms，0 表示关闭平滑。两个时间参数均须为有限非负数。
- `tap.minDuration` 默认 0 ms，包含边界且不得超过 `maxDuration`。同样适用于 `multiTap`、`doubleTapPan` 的首次点击、`twoFingerTap`、`multiFingerTap` 和 `multiFingerMultiTap`。多指点击从首指按下计时到末指抬起，连续点击逐次判断。
- `swipe.velocityMode` 默认 `'average'`，按全程平均速度判断。设为 `'release'` 后按松手速度判断。方向仍按累计位移判断，事件保留两种速度。

## 长按缩放与多指变换

通过 `plugins` 注册以下识别器。两者均提供 `Start`、更新（无后缀）、`End` 和 `Cancel` 回调。取消时可恢复本次操作前的视图。

- `createLongPressZoom()` 默认单指按住 500 毫秒（`delay`），等待期间允许移动 10 个输入单位（`tolerance`）。激活时固定 `origin`，`scale` 从 1 开始。每向上拖动 100 个单位（`distancePerDoubling`）倍率翻倍，向下拖动相同距离倍率减半。`deltaScale` 为相邻两次倍率之比。抬指时应用最终倍率，增加触点会取消缩放。与拖动共用时可用竞争规则选择一个手势。
- `createMultiFingerTransform()` 默认等待 3 个触点（`pointers`，最少 2 个），`maxPressInterval` 默认不限。全部触点到齐时开始，以所有触点的中心计算平移，按最小二乘法拟合统一缩放和旋转。首次抬指时计入抬指位置并结束，换指或增加触点会取消。每次渲染都将 `matrix` 应用于开始时的视图。

```ts
import {
  createBasicGesture,
  createLongPressZoom,
  createMultiFingerTransform,
} from 'one-touch/recognizers'

const gesture = createBasicGesture({
  plugins: [createLongPressZoom(), createMultiFingerTransform()],
  onLongPressZoom: ({ origin, scale }) => console.log(origin, scale),
  onMultiFingerTransform: ({ matrix }) => console.log(matrix),
})
gesture.destroy()
```

滑动失败时，`trace` 的 `reason` 区分中断、时长、距离、速度、轴向、方向及角度限制。

## 单指轨迹识别

从 `one-touch/recognizers` 或 `@one-touch/recognizers` 按需注册。两个识别器均在松开时计入最后坐标，成功后触发一次事件。取消、换指、增加触点或去除连续重复点后超过 2048 个点会使本次识别失败。

- `createCircle()` 以外接矩形中心估算圆心，宽高之和的四分之一为半径。`minRadius` 默认 12 个输入单位。首尾距离上限 `maxGap` 和径向偏差上限 `maxDeviation` 分别为半径的 0.5 和 0.18 倍。相邻点圆心角最多 60°，净转角为一圈上下 45°，累计反向转角最多 15°。`onCircle` 返回 `circleCenter`、`radius` 和 `clockwise`（屏幕 Y 轴向下）。
- `createPathGesture({ template })` 接受 2 至 2048 个有序有限坐标点，模板总长须大于零。`minLength` 默认 24 个输入单位。模板和输入按弧长等距采样 33 个点，起点移到原点，总长缩放为 1。匹配保留朝向和绘制顺序，允许平移、等比缩放和变速。`onPathGesture` 返回原始长度 `pathLength` 和归一化均方根误差 `error`，误差上限 `maxError` 默认 0.06。

```ts
import { createManager } from 'one-touch/manager'
import { createCircle, createPathGesture } from 'one-touch/recognizers'

const gesture = createManager({
  plugins: [
    createCircle(),
    createPathGesture({
      template: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
      ],
    }),
  ],
  onCircle: event => console.log(event.clockwise),
  onPathGesture: event => console.log(event.error),
})
```

## 插件依赖与事件订阅

`createTap()` 提供 `manager.extensions.tap.hasPendingTap()`，用于查询轻触是否仍在等待双击判定。`createLongPress()` 提供 `manager.extensions.longPress.isPending()`，用于查询长按计时器是否仍在等待触发。仅查询状态不会启动计时器，插件内部订阅与应用监听器均可触发按需计时。

`createMultiTap()` 可单独使用。与 `createLongPress()` 组合时，按 `[createLongPress(), createMultiTap()]` 注册。连击识别器会订阅 `longPress`，即使应用未提供 `onLongPress`，识别到长按也会清空连击计数。

## 插件注册顺序

默认预设通过顶层字段配置内置手势。`options` 只配置追加的插件，例如 `{ plugins: [edge], pan: { threshold: 8 }, options: { edge: { width: 32 } } }`。

默认派发顺序为 `tap`、`longPress`、`pan`、`swipe`、`pinch`、`rotate`、`twoFingerPan`、`transform`、`multiTouch`。通过 `only` 选择其中一部分，传入 `[]` 跳过全部内置识别器。`plugins` 始终按声明顺序追加。重复名称、未知名称、非数组值和未选中识别器的阈值配置会抛错。`singleTap` 和 `doubleTap` 是 `tap` 的事件。要配置双击，请选择 `tap` 并传入顶层 `doubleTap`。

`createGesture`、`createBasicGesture` 和 `createDefaultPlugins` 将 `options.plugins` 排在选中的内置插件之后，按完整顺序校验。使用 `createManager` 可自行指定全部插件。必需依赖和已安装的可选依赖都须先于使用方注册。直接传入数组字面量，或用 `as const` 保留元组。TypeScript 会检查整个元组中的事件名与回调名冲突，包括预设内置插件。管理器在执行 `setup` 前校验动态数组和插件对象引用。
