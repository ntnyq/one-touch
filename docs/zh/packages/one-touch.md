# OneTouch

在 [Vue](vue.md) 和 [React](react.md) 组件中通过 `useGesture` 管理会话。浏览器使用元素引用，小程序使用 `handlers`，组件卸载时自动清理。

需要选择识别器或配置优先级时，使用 [createManager 和组合规则](../guide/composition.md)。管理器与 `createGesture` 接受相同的输入和平台适配器。

运行 `pnpm add one-touch` 安装发布包。根入口提供会话管理和内置手势识别。每个交互区域使用独立实例。

H5 使用 [bindGesture](./dom.md) 绑定元素。微信原生、Taro React、Taro Vue 和 uni-app Vue 3 使用 [createTouchHandlers](./miniprogram.md) 转发组件事件。每个区域只绑定一次。

`createGesture()` 在初始化时校验识别器配置。无效阈值或定时器延迟会抛出 `RangeError`。调用 `updateOptions()` 更新已安装的配置，更新失败时保留当前会话。

从 `one-touch/react-native-reanimated` 导入 `createReanimatedAdapter`，在 UI 线程处理平移、捏合和旋转。 [React Native Reanimated](react-native-reanimated.md)

设置 `touchAction: 'compute'` 后，DOM 绑定按已启用的识别器推导滚动和缩放策略。横向拖动可用 `only: ['pan']` 和 `pan: { axis: 'x' }` 保留纵向滚动和页面双指缩放。省略 `touchAction` 保留现有 CSS，显式 CSS 值优先。

## 根入口导出

- **函数** [`normalizeTouch`](../api/core.md#normalize-touch)、[`createGesture`](../api/basic.md#create-gesture)
- **常量** [`INPUT_TYPE`](../api/core.md#input-type)
- **类型** [`CoreGestureOptions`](../api/core.md#core-gesture-options)、[`GestureFrame`](../api/core.md#gesture-frame)、[`GestureInput`](../api/core.md#gesture-input)、[`GestureInstance`](../api/core.md#gesture-instance)、[`InputType`](../api/core.md#input-type-union)、[`Point`](../api/math-geometry.md#point)、[`TouchEventLike`](../api/core.md#touch-event-like)、[`TouchPoint`](../api/core.md#touch-point)、[`GestureOptions`](../api/basic.md#gesture-options)、[`MotionEvent`](../api/motion-events.md#motion-event)、[`PinchEvent`](../api/motion-events.md#pinch-event)、[`RotateEvent`](../api/motion-events.md#rotate-event)、[`TwoFingerPanEvent`](../api/motion-events.md#two-finger-pan-event)、[`TransformEvent`](../api/motion-events.md#transform-event)

根入口的 `createGesture` 是 `one-touch/recognizers` 中 `createBasicGesture` 的别名，返回的管理器支持 `subscribe()` 订阅和 `extensions` 扩展。可从 `one-touch/manager` 导入 `GestureManager` 类型。详见[各入口的导出列表](../guide/api.md)，包括平台适配器、框架绑定和插件接口。

从 `one-touch/manager` 导入 [`validatePlugins`](../api/registrations.md#validate-plugins) 和 [`PluginDiagnostic`](../api/registrations.md#plugin-diagnostic) 类型，可在安装前检查有序插件列表与组合规则。

从 `one-touch/plugin` 导入 `definePlugin` 和 `event`。当 `counter` 声明 `events: { increment: event<number>() }` 时，`createGesture({ plugins: [counter] })` 会推导出 `onIncrement` 的数值参数、插件默认配置对应的字段和 `setup` 返回的实例扩展。

## API

- `createGesture(options?)` 接收[手势回调](./recognizers.md)、`onInput` 和可选插件。`GestureOptions<T, P>` 中的 `T` 表示原生事件类型，`P` 表示追加的插件元组。
- 通过 `options` 配置追加插件。例如 `createGesture({ plugins: [edge], options: { edge: { width: 32 } }, pan: { threshold: 12 } })` 同时配置自定义插件和内置拖动手势。
- [normalizeTouch(type, event, previous?)](./core.md) 将平台事件转换为触点快照。也可直接传入应用坐标。
- 使用 `feed` 输入快照，使用 `getState` 读取状态。通过 `cancel`、`reset`、`disable`、`enable` 和 `destroy` 管理[会话](./core.md)。

从 `one-touch/recognizers` 导入 `createMultiFingerTap`、`createMultiFingerLongPress` 和 `createMultiFingerPan`，在 `plugins` 中按需注册。三者默认识别双指，传入 `{ pointers: 3 }` 可识别三指点击、长按和拖动。默认在触点到齐 500 毫秒后触发一次 `onMultiFingerLongPress`，回调接收最新输入帧。

## 示例

将两个触点从 (0, 0)、(10, 0) 移到 (5, 0)、(25, 0)。两指距离扩大到原来的两倍，原中心 (5, 0) 移到 (15, 0)。[矩阵](./math.md)包含累计变换，每次更新时将矩阵应用于初始内容。

```ts
import { createGesture } from 'one-touch'

const gesture = createGesture({
  transform: { minPointers: 1, maxPointers: 2, shouldPreserveMotion: true },
  onTransform({ matrix }) {
    console.log(matrix) // [2, 0, 0, 2, 5, 0]
  },
})
const start = [
  { id: 1, x: 0, y: 0 },
  { id: 2, x: 10, y: 0 },
]
const move = [
  { id: 1, x: 5, y: 0 },
  { id: 2, x: 25, y: 0 },
]
gesture.feed({
  type: 'start',
  timeStamp: 0,
  points: start,
  changedPoints: start,
})
gesture.feed({ type: 'move', timeStamp: 16, points: move, changedPoints: move })
gesture.feed({ type: 'end', timeStamp: 32, points: [], changedPoints: move })
gesture.destroy()
```

从 `one-touch/devtools` 导入 `createRecorder`、`replay` 和 `createDebugger`，将回放时钟传给根入口的 `createGesture`。 详见[录制、回放与调试](devtools.md)。

从 `one-touch/recognizers` 注册[进阶手势](recognizers.md)，从 `one-touch/dom` 绑定[滚轮与悬停](dom.md)。[物理模块](physics.md) 通过 `one-touch/physics` 独立导入。

## Canvas 与小游戏入口

给 `createGesture` 传入 `mapPoint` 后，手势使用场景坐标。从 `one-touch/math` 导入 `createCanvasMapper`。小游戏全局输入使用 `one-touch/miniprogram` 导出的 `bindMiniGame` 和类型 `MiniGameTarget`。

[平台兼容矩阵](../develop/compatibility.md)

## 接入与升级

根入口可独立于 React 和 Vue 使用。导入 `one-touch/react` 前安装 React 18 或 19，导入 `one-touch/vue` 前安装 Vue 3.3 及以上的 3.x 版本。

[发布检查与兼容性](../develop/release.md)

## 拖动意图与速度

`pan.axis` 可选 `'auto'`（默认）、`'x'` 或 `'y'`。累计位移达到 `axisThreshold` 时比较两轴位移的绝对值，相等时选横轴。默认值 0 表示在达到 `threshold`（默认 8）时判断。初始主轴不匹配时，拖动退出本次竞争。两个阈值均满足后才触发 `panStart`。

`transform.shouldPreserveMotion` 默认为 `true`，触点变化时保留累计运动。设置为 `false` 后，触点变化时重新开始变换。

拖动事件的 `isIntentional` 为 `true`，`initialDirection` 记录首次判定的方向。自动模式下 `axis` 随累计位移更新。指定轴或设置 `shouldLockAxis: true` 时，主轴固定，`direction` 只取该轴上的帧间方向。`shouldLockAxis` 默认为 `false`。原始 `movement` 和 `delta` 保留两个分量。原生滚动仍由平台控制。

`MotionEvent.velocity` 和滑动判定沿用全程平均速度。`instantaneousVelocity` 为帧间速度，`speed` 为其大小，单位为坐标单位/ms。`direction` 表示帧间方向（`left`、`right`、`up`、`down` 或静止时的 `none`）。`releaseVelocity` 按帧间隔平滑，反向时重置对应分量。相邻两帧静止且间隔至少 60 ms 时归零。重复时间戳下瞬时速度为零，松手速度沿用上次估计。

`createManager` 和根入口 `createGesture` 返回的管理器支持 `disable('pan')` 和 `enable('pan')`。参数为已注册的插件名，例如 `tap` 同时控制三种点击事件。改变启用状态会取消整个当前会话，清理所有待执行任务，并从下次按下生效。重复设置相同的插件状态会保留会话。无参调用 `disable()` 禁用全部输入。调用 `enable()` 后接受新的按下事件，单独禁用的插件仍保持禁用。

`gesture.updateOptions({ pan: { threshold: 12 } })` 按已注册的识别器名称更新配置。普通对象按字段浅合并，例如原有的 `pan.axis` 会保留。注册 `tap` 后，调用 `updateOptions({ tap: { doubleTap: { distance: 16 } } })` 更新双击距离并保留原有间隔。插件列表、组合规则、回调、时钟和坐标映射在创建时指定。通过 `subscribe()` 增减订阅。

字段值变化时，管理器取消当前会话，清除待确认的单击、长按等任务，下次按下时使用新配置。空更新和相同值保留会话。订阅、暂停状态和单独禁用的插件保持不变。管理器重新执行所有插件的 `setup`，更新后请从 `gesture.extensions` 重新读取扩展。

```ts
import { createGesture } from 'one-touch'

const gesture = createGesture({
  pan: {
    axis: 'x',
    axisThreshold: 12,
  },
  onPanEnd(event) {
    console.log(event.initialDirection, event.releaseVelocity.x)
  },
})

gesture.disable('pan')
gesture.enable('pan')
gesture.updateOptions({ pan: { threshold: 12 } })
```

## 交互控制

输入帧只读。使用 `updateOptions()` 浅合并识别器配置。将同一实例重新绑定到同一目标前，请先解绑。

使用 `gesture.once(name, listener)` 订阅一次事件。默认预设在触点数量跨越双指阈值时调用 `onMultiTouchStart` 或 `onMultiTouchEnd`。从 `one-touch/physics` 导入 `createViewport`，从 `one-touch/manager` 导入 `createNestedGesture`，从 `one-touch/recognizers` 导入 `createMultiTouch`，从 `one-touch/devtools` 导入 `inspectRecording`。

## 触控笔与触控板

在 `onInput` 中读取 `TouchPoint.pressure` 和可选的 `TouchPoint.pen`。触控笔的 `tiltX`、`tiltY`、`twist` 以度为单位，`tangentialPressure` 范围为 −1 到 1。DOM 适配器将缺失的笔轴读数设为 0。坐标映射、录制与回放保留这些字段。

从 `one-touch/dom` 导入 `bindTrackpad(target, listener, options?)`。回调接收 `TrackpadSample` 和原始 `WheelSample`。滚动时 `deltaX`、`deltaY` 以 CSS 像素为单位（行按 16、页按 800 换算），`scale` 为 1。触控板捏合或鼠标滚轮产生的 Ctrl + wheel 都按 `clientX`、`clientY` 为中心缩放，平移量为 0。将当前倍率乘以 `scale`。卸载时调用返回的解绑函数。

在 `createNestedGesture` 中，`accepts(frame, delta)` 可返回布尔值或本帧能消费的有符号位移。每个分量必须位于 0 和对应输入分量之间。若水平位置为 40 px，上限为 50 px，向右移动 30 px 时返回 `{ x: 10, y: 0 }`。子管理器收到边界移动和取消，父管理器从边界开始，同帧收到剩余 20 px。需要即时响应时将双方的 `pan.threshold` 设为 0。移交后保留已提交的位置，默认在下一次按下时重新选择优先级。调用 `cancel()` 会清除所有候选管理器的待执行任务。

从 `one-touch/dom` 或 `@one-touch/dom` 导入 `consumeScroll`。在滚动容器的候选项中使用 `accepts: (_, delta) => consumeScroll(element, delta, 'y')`。函数按手指主轴同步修改滚动位置，返回已消费的手指位移（CSS 像素）。省略轴时选择主轴，指定 `'x'` 或 `'y'` 时移交其他方向。滚动中忽略次轴抖动，到边界后将余量交给下一项。适用于滚动偏移非负、关闭平滑滚动的容器。手动协调时设 `touchAction: 'none'`，避免在回调中重复滚动。要让浏览器处理整个纵轴，按下前设 `pan-y` 并在路由的 `native` 回调中保留纵轴。

调用 `createNestedGesture(candidates, { reselectOnDirectionChange: true })` 后，反向移动或主轴变化时重新检查高优先级候选项。需要由宿主处理滚动时，在同一对象中设置 `native`。默认单向移交。若高优先级候选项都拒绝，父管理器继续处理。宿主接管后保持至松手。移交起始帧带 `isHandoff` 标记，避免误触点击和长按。重置会依次清理所有候选管理器，再抛出首个清理异常。

横纵位移相等时 `consumeScroll` 选择横轴。每个元素按轴累计小数像素，到达几何边界时才移交余量。将路由提供的原始位移对象直接传给各层容器。每次按下独立累计，父容器中途接管时也从当前滚动位置开始。静止帧保留余量，外部滚动后以新位置为准。独立调用时，每次按下先传一次零向量。

展开 Playground 的「识别器、组合规则与自定义插件」，启用 `travel`，指定轴和距离。单指沿指定轴首次达到阈值时触发一次。可逐项启停插件，按优先级选两个不同插件，对比 `race`、`exclusive`、`sequence` 和 `simultaneous`。JSON 保存规则和配置。生成的 Vitest 文件内嵌插件，并断言参数、顺序和时间。要调试自己的识别逻辑，可修改 `examples/vanilla/inspectPreset.ts` 后重新构建。导入的 JSON 仅选择已注册的代码。回放保留 `isHandoff`。

移交时，路由在边界生成起始帧。自定义边缘识别器应在首帧检查 `isHandoff === true`，调用 `fail()` 退出竞争。内置边缘滑动要求手指实际按在边缘。若 `native`、`accepts` 或同步回调抛错，路由会清理所有候选管理器及待执行定时任务，再抛出原始异常。下一次按下可重新开始。取消和禁用时，当前管理器接收取消帧，其余候选管理器各重置一次。销毁路由时静默重置各候选管理器。

抬指时，`points` 保留仍按下的触点，`changedPoints` 传入已抬起触点的最终坐标。复合变换先按原触点 ID 计算最后一段位移，再以剩余触点为基准。渲染时在 `onTransform` 和 `onTransformEnd` 中都应用累计矩阵。已激活的双指缩放、旋转和平移也会在结束事件中计入最后一段变化。换指时重新建立基准。

## 按需注册侧滑列表的识别器

`createGesture` 默认安装内置识别器。按需打包时用 `createManager` 显式注册工厂，运行时 `disable()` 仍会保留代码。若抬手前有 9 px 的移动帧，默认 Pan 达到 8 px 阈值，即使只订阅 Tap 也会抑制点击。仅注册 Tap 时容差为 10 px。若位移仅在抬手时上报，两种配置都会触发 Tap。

侧滑超过 88 px 操作区的一半时，松手后展开。取消时恢复上次位置，删除操作由用户点击按钮确认。

```ts
import { bindGesture } from 'one-touch/dom'
import { createManager } from 'one-touch/manager'
import { createTouchHandlers } from 'one-touch/miniprogram'
import { createPan } from 'one-touch/recognizers'

export function createRow(render: (x: number) => void) {
  let saved = 0
  const offset = (x: number) => Math.max(-88, Math.min(0, saved + x))
  return createManager({
    plugins: [createPan({ axis: 'x', shouldLockAxis: true })],
    onPan: ({ movement }) => render(offset(movement.x)),
    onPanEnd({ movement }) {
      saved = offset(movement.x) < -44 ? -88 : 0
      render(saved)
    },
    onPanCancel: () => render(saved),
  })
}

export function mountRow(surface: HTMLElement) {
  const row = createRow(x => {
    surface.style.transform = `translateX(${x}px)`
  })
  const unbind = bindGesture(surface, row, { touchAction: 'pan-y pinch-zoom' })
  return () => {
    unbind()
    row.destroy()
  }
}

export function setupWeChatRow(render: (x: number) => void) {
  const row = createRow(render)
  return {
    handlers: createTouchHandlers(row),
    hide: row.cancel,
    unload: row.destroy,
  }
}
```

每行创建独立实例。微信端用 `setData` 渲染，将按下、移动、抬起、取消分别转发给对应处理器，页面隐藏和卸载时分别调用 `hide` 和 `unload`。用 `bindtouchmove` 放行冒泡，或用 `catchtouchmove` 拦截，并在宿主滚动容器中验证。

普通按钮沿用 CSS。横滚容器中的垂直抽屉可用 `pan-x pinch-zoom`。仅在自定义缩放区设置 `none`，并提供缩放按钮。只需输入帧时可使用 `import { createSession } from 'one-touch/core'`。

## 输入校验与恢复

`points` 和 `changedPoints` 的 x、y 必须是有限数，最后抬起的触点也适用。直接调用 `feed` 时，非有限坐标或时间戳会在调用 `mapPoint` 前抛出 `RangeError`。映射结果也必须是有限坐标。两个列表可包含同一 ID，活动列表内的 ID 须唯一。基础会话在校验失败时保留上一有效帧，`onInput` 抛错时已接收当前帧。可沿用现有触点继续输入，或调用 `reset()` 清空会话。

`normalizeTouch` 要求时间戳、坐标、ID 和提供的压力值均为有限数。每个列表的长度须为非负安全整数，列表内的 ID 须唯一。事件、列表或触点缺失也会导致校验失败。无效的 `start` 和 `move` 会生成空输入，会话忽略该输入并保留上一帧。无效的 `end` 和 `cancel` 会生成空取消帧，沿用上一中心，管理器清理待确认的识别任务。`rawEvent` 保留宿主事件。插件或回调抛错时，管理器清理会话并重新抛出原异常。

基础会话在映射抬起或取消事件的坐标时抛错，`bindGesture` 会静默清空旧触点并重新抛出原异常。若会话已接收部分抬指帧，随后 `onInput` 抛错，剩余触点仍保持活动状态。

## 滚轮与鼠标输入

`bindWheel` 和 `bindTrackpad` 的第三个参数为 `WheelOptions`，默认使用被动监听。已有回调若需阻止滚动，升级时传入 `{ passive: false }`，并且仅在 `event.cancelable === true` 时调用 `event.preventDefault?.()`。

鼠标拖动期间，元素失焦、打开上下文菜单，或移动事件的 `buttons` 明确显示主键已松开时，绑定器取消会话并释放捕获。缺少 `buttons` 时跳过按键判断。触摸输入忽略按键状态。

触控笔按下后，若移动事件的 `buttons` 从非零变为零，或 `pointerout` 上报 `buttons: 0` 且没有 `relatedTarget`，绑定器按 `pointerCancel` 策略取消输入。跨元素移动或移动时始终上报零按键不会触发这项判断。

## 工厂函数选择

只处理输入帧时，从 `one-touch/core` 导入 `createSession` 和 `CoreGestureOptions`。根入口的 `createGesture` 安装默认预设。需要选择识别器时，从 `one-touch/manager` 导入 `createManager`。

React 和 Vue 的 `useGesture` 使用默认预设。用 `usePluginGesture` 按需注册时，传入引用稳定的 `plugins` 元组。`PluginGestureOptions` 根据元组推导回调和组合规则名称。按默认阈值，仅注册 Tap 时移动 9 px 仍可触发点击。加入 Pan 后，中间移动事件可使点击失效。

## 滑动与进阶手势

从 `one-touch/recognizers` 按需导入 `createEdgePan`、`createFlick`、`createForcePress`、`createMultiFingerMultiTap`、`createPanHold`，通过 `plugins` 注册。默认预设保持 9 个插件。

`swipe.direction` 可取 `left`、`right`、`up`、`down`，默认不限。`axis` 可取 `auto`（默认）、`x`、`y`。松手时按累计位移判断，横纵位移绝对值相等时选横轴。`maxAngle` 为偏离主轴的最大角度，取 0 到 45 度，默认 45 度。所有条件须同时满足。`minDuration` 默认 0 ms，不得超过 `maxDuration`，实际时长须大于零。

`twoFingerTap` 和 `multiFinger*` 支持 `maxPressInterval`，限制首指到末指按下的时间差。双指点击、多指点击、多指连续点击和多指滑动还支持 `maxReleaseInterval`，限制首指到末指抬起的时间差。两项均以毫秒为单位，包含边界，默认为 `Infinity`。

## 浏览器输入策略

`pointerTypes` 按按下时的设备类型过滤，例如 `['touch', 'pen']`。省略时接受所有设备，空数组禁用触点输入。Touch Events 回退按 `touch` 处理。`preventClick: true` 需要注册了 `pan` 的管理器，在 `panEnd` 后捕获并拦截下一次指针点击。新按下会清除拦截标记，键盘点击保留。`preventContextMenu: true` 阻止目标上的默认菜单。两项默认关闭。传入 `signal` 后，调用 `AbortController.abort()` 会解绑；已中止的信号跳过绑定。

## 拖动、点击与滑动参数

- `pan.threshold` 默认按直线距离判断，默认值为 8。传入 `[x, y]` 时，按主轴分量的绝对值与对应阈值比较。横纵位移相等时选横轴。`doubleTapPan.threshold` 也支持这两种写法。
- `pan.axisAngle` 限制首次判定时偏离主轴的角度，范围为 0 到 45 度，默认 45 度。超过角度限制时退出本次识别。`activationDelay` 默认 0 ms，延迟结束后仍须有满足条件的移动才会激活。
- `pan.maxPointers` 默认为 1，须为正安全整数。允许多指时按首指计算中心与位移。触点超限或首指先于其他手指离开会取消已激活的拖动。
- `pan.resumeAfterMultiTouch` 默认为 `false`。开启后，触点从多个减少到一个时，若原拖动已中断，剩余手指从当前位置重新计算位移、速度、方向和激活延迟。下一次满足阈值的移动依次触发 `panStart` 和 `pan`。若 `maxPointers` 允许原主指继续拖动，则沿用原起点。取消后继续拖动还需设置顶层 `pointerCancel: 'contact'`。
- `pan.filterTaps` 默认关闭。开启后，移动距离须严格超过共享的 `tap.tolerance` 才开始拖动。未共享点击状态时使用 10。`pan.velocityWindow` 仅控制拖动松手速度的平滑时间，默认 60 ms，0 表示关闭平滑。两个时间参数均须为有限非负数。
- `tap.minDuration` 默认 0 ms，包含边界且不得超过 `maxDuration`。同样适用于 `multiTap`、`doubleTapPan` 的首次点击、`twoFingerTap`、`multiFingerTap` 和 `multiFingerMultiTap`。多指点击从首指按下计时到末指抬起，连续点击逐次判断。
- `swipe.velocityMode` 默认 `'average'`，按全程平均速度判断。设为 `'release'` 后按松手速度判断。方向仍按累计位移判断，事件保留两种速度。

## 输入过滤与移出取消

`buttons` 是允许的鼠标按键位掩码，范围为 0 到 31。主键为 1（默认），次键为 2，中键为 4，后退和前进键分别为 8 和 16。设为 3 可接受主键或次键，0 禁用鼠标。使用次键拖动时，设置 `preventContextMenu: true` 避免浏览器菜单中断拖动。移动时允许的按键全部松开会取消会话。

按下子元素时，绑定元素保留子元素的原生点击和指针捕获。绑定器在窗口的捕获阶段跟踪活动指针，即使子元素阻止冒泡也能处理松开事件。未捕获的指针即将进入 iframe 时，绑定器会请求指针捕获。若捕获失败，则取消会话。窗口失焦、触发 `pagehide` 或 `visibilitychange` 表明文档已隐藏时，绑定器会取消当前的鼠标、触控笔和触摸会话。页面恢复后绑定仍然有效。

`ignore` 接受 CSS 选择器（例如 `'button, input'`）或接收原始事件的判断函数。仅在按下时检查。选择器匹配事件路径中绑定元素以内的后代，包括开放式 Shadow DOM 中的元素。后代匹配选择器或判断函数返回 `true` 时，忽略该触点及其后续的移动、抬起和取消。`cancelOnLeave` 默认关闭。开启后，移动或抬起时任一参与触点超出目标的 `getBoundingClientRect()` 会取消整个会话，包括待触发的长按。边界上的点仍有效，检查使用坐标映射前的浏览器坐标。

## 缩放、旋转与吸附

`createTransformMapper(options?)` 接受 `TransformMappingOptions`。将 `onTransform` 的累计数据传入返回的函数，得到用于渲染的 `scale`、`rotation` 和 `origin`，原始事件与矩阵保持不变。

- 缩放结果为 `scale ** scaleSensitivity`，旋转结果为 `rotation * rotationSensitivity`。两种灵敏度均为有限非负数，默认 1。设为 0 分别固定倍率为 1、角度为 0。
- `snapAngles` 默认为空数组。按最短角距离吸附，每 360 度重复，保留累计圈数。等距时优先使用数组中靠前的角度。`snapTolerance` 默认 5 度，范围为 0 到 180 度，包含边界。
- `origin` 默认跟随当前触点中心，可传入固定的 `{ x, y }`。调用 `view.zoom(scale, { pivot, delta })` 前将坐标转换为相对内容中心的偏移。围绕视口中心缩放时可直接调用 `view.zoom(scale, { delta })`。

```ts
import { createTransformMapper } from 'one-touch/physics'

const map = createTransformMapper({
  scaleSensitivity: 0.5,
  snapAngles: [0, 90, 180, 270],
})
const display = map({ scale: 4, rotation: 448, center: { x: 20, y: 10 } })
console.log(display.scale, display.rotation) // 2, 450
```

## 长按缩放与多指变换

从 `one-touch/recognizers` 导入 `createLongPressZoom` 和 `createMultiFingerTransform`，按需注册到 `plugins`。React Native 组件从 `one-touch/react-native` 导入 `useNativeGesture`，已有会话使用 `createNativeTouchHandlers`。

## 框架与调试

从 `one-touch/angular` 导入 `OneTouchDirective` 并加入组件的 `imports`，即可在模板中使用 `<button [oneTouch]="options" (oneTouchTap)="onTap($event)">`。

在 Angular 20–22 的组件或指令中，从 `one-touch/angular` 导入 `injectGesture` 或 `injectPluginGesture`。两者在浏览器渲染后绑定宿主元素，并在销毁时解绑。

从 `one-touch/solid` 导入 `createGesture` 或 `createPluginGesture`，从 `one-touch/svelte` 导入 `gesture` 或 `pluginGesture`。使用 `one-touch/devtools` 的 `createLiveDebugger` 查看实时触点和识别结果。

## 交互计算

调整矩形尺寸、计算边缘滚动速度和管理放置目标。

```ts
import { createResize } from 'one-touch/interactions'

const resize = createResize({ edges: { right: true } })
const start = { x: 0, y: 0, width: 100, height: 50 }
const { rect } = resize(start, { x: 20, y: 0 })
console.log(rect.width) // 120
```

向 `createResize` 返回的函数传入起始矩形和累计位移。用 `bounds` 限制范围，用 `grid` 设置尺寸步长。

`createEdgeVelocity()(30, 200)` 返回每秒 −200 个坐标单位。输入为局部位置和可见长度。

用 `createDropzone` 创建放置控制器，通过 `register` 注册目标。拖动时调用 `update(item, pointer, rect)`，释放时调用 `drop()`，中断时调用 `cancel()`，卸载时调用 `destroy()`。

## 交互预设

从 `one-touch/presets` 导入。每个工厂返回独立的管理器，第二个参数可传 `{ clock, mapPoint, trace, lifecycleNow, onInput, plugins, options }`。宿主负责初始渲染、滚动策略和坐标转换。中断时调用 `cancel()` 回滚预览，卸载时先解绑再调用 `destroy()`。

- `createImagePreviewPreset({ bounds, maxScale, render })` 支持单指平移、双指缩放和抬指接续。`bounds()` 返回与输入同坐标系的 `left, top, width, height`。按图像中心渲染 `{ x, y, scale }`，倍率范围从 1 到 `maxScale`。
- `createCanvasPreset(render)` 使用画布局部坐标，跨会话累积平移、缩放、旋转。将六个系数传给 `context.setTransform(...matrix)`。
- `createCarouselPreset({ count, width, index, render })` 横向切换相邻页，初始页默认 0。`createDrawerPreset({ height, open, render })` 上拉打开底部抽屉，默认关闭。`render(position, settled)` 接收小数页码或 0 至 1 的展开比例。位移达到行程的三分之一或同向松手速度达到 0.5 px/ms 时切换，取消时恢复原位置。
- `createDragSortPreset({ count, rowHeight, getScrollTop, hold, preview, commit })` 使用等高列表的局部坐标。`hold` 可选，沿用 `longPressPan` 参数。长按后 `preview({ from, to, offset })` 显示目标行和纵向位移，结束或取消时传入 `null`。仅在松手且索引变化时调用 `commit(from, to)`。 列表可滚动时，使用相对可视区域的触点坐标，并通过 `getScrollTop` 返回当前垂直滚动偏移。滚动后调用 `refresh()`，即使手指静止也能更新目标行。
- `createSplitPanePreset({ size, axis, ratio, min, max, snapPoints, snapDistance, render })` 按首栏比例分配空间。`size` 为扣除分隔条后的可用长度，也可传入函数，在每次拖动开始时测量。默认沿 `x` 轴移动，可指定 `'y'`。初始比例默认 0.5，范围默认 0 到 1。可选吸附点使用相同比例单位，默认吸附距离为 0.03。`render(ratio, settled)` 在拖动中报告预览，松手时保存比例，取消时恢复上次比例。
- `createBoardPreset({ columns, preview, commit })` 支持列内排序、跨列移动和空列插入。每个 `BoardColumn<T>` 提供唯一的 `id`、`getRect()` 和按视觉顺序返回 `{ item, rect }[]` 的 `getCards()`。用 `accept`、`priority`、`overlap` 控制目标命中。拖动时保留源卡片占位，按 `BoardMove<T>` 的 `rect` 绘制浮层，`to` 为 `null` 表示没有可用目标。滚动后调用 `refresh()`。结束时先调用 `preview(null)`，仅在位置变化且目标有效时调用 `commit(item, from, to)`。`BoardPosition` 包含列标识 `column` 和从零开始的 `index`，目标索引按移除源卡片后的顺序计算。
- `createImageCropPreset({ bounds, initial, handleSize, minSize, maxSize, aspectRatio, grid, render })` 使用同一坐标系下的图像边界和初始裁剪框。拖动内部移动选区，拖动四边或四角调整尺寸。默认手柄向内延伸 12 个单位，最多占对应边长的三分之一，设为 0 时仅允许移动。最小宽高默认各 1。初始选区必须满足范围和宽高比约束。`render(rect, settled)` 提供预览或最终矩形，取消时恢复原选区。

```ts
import { createGestureProfiler } from 'one-touch/devtools'
import { createCarouselPreset } from 'one-touch/presets'

const profile = createGestureProfiler({ now: Date.now })
const carousel = createCarouselPreset(
  { count: 3, width: 320, render: console.log },
  { trace: profile.trace, onInput: profile.onInput },
)
profile.start()
carousel.feed({
  type: 'start',
  timeStamp: 0,
  points: [{ id: 1, x: 100, y: 20 }],
  changedPoints: [],
})
carousel.cancel()
console.log(profile.stop().metrics)
carousel.destroy()
```

从 `one-touch/dom` 导入 `createAutoScroll`，用视口坐标调用 `update`。从 `one-touch/math` 导入 `Rect`、`containsPoint` 和 `getIntersectionArea`。

## 单指轨迹识别

从 `one-touch/recognizers` 按需注册 `createCircle()` 和 `createPathGesture({ template })`，使用 `onCircle` 与 `onPathGesture` 处理单指松开事件。

## 键盘操作

键盘拖动、排序、调整尺寸、焦点导航和状态播报见 [one-touch/accessibility](./accessibility.md)。

从 `one-touch/dom` 导入 `bindKeyboard(target, handle)`，为可聚焦控件提供拖动的键盘替代操作。回调接收 `key` 和 `repeat`，返回 `true` 时阻止默认行为。卸载时调用返回的解绑函数。

## 插件输入

`enabled` 默认为 `true`，可设为初始布尔值或首帧判断函数。管理器依次检查 `enabled(frame, options)` 和 `apply(frame, options)`，结果在本次会话内保持不变。插件可按需实现 `onStart`、`onMove`、`onEnd`、`onCancel`。可选的 `onFrame` 在阶段钩子之后执行，也接收追加触点和部分抬指的输入。

## 插件清理

在 `setup` 中同步注册清理函数。每次重置先执行返回的 `reset()`，再按注册顺序执行 `onReset(fn)` 的回调。销毁时先执行 `destroy()`，再按注册逆序执行 `onDispose(fn)` 的回调，每个注册项只执行一次。直接销毁会跳过重置，因此需要在两个阶段都执行的操作应分别注册。

## 几何、编辑与惯性运动

从 `one-touch/math` 导入 `invertMatrix` 和 `transformPoint`，将指针位置转换为场景坐标。从 `one-touch/interactions` 导入 `createMove` 和 `createRotate`，移动矩形或绕指定中心旋转。松手后，从 `one-touch/physics` 导入 `getDecayTarget` 预测自由衰减的停止位置，使用 `createInertia` 对带有边界和吸附点的运动进行采样。

## 插件依赖与事件订阅

在 `definePlugin` 中用 `requires` 声明必需依赖，用 `optional` 声明可选依赖。将同一个插件对象排在使用方之前，TypeScript 会从对象推导 `getExtension(name)` 的返回值和 `subscribe(event, listener)` 的事件载荷。按名称引用自定义插件时，扩展类型来自 `GestureExtensionMap`，事件名来自 `GesturePluginMap` 或同名的已注册事件。

可选依赖缺席时，`getExtension(name)` 返回 `undefined`，`subscribe(event, listener)` 返回可重复调用的空操作函数。已注册的依赖都须排在使用方之前。直接传入 `plugins` 数组时，`createManager` 自动推导元组并检查必需依赖缺失、重复注册、依赖顺序以及事件名与回调名冲突。单独保存数组时可用 `as const` 保留顺序信息。管理器在运行时校验动态数组和插件对象引用。

从 `one-touch/plugin` 导入类型 `PluginDependency` 可标注依赖项。

`createTap()` 提供 `manager.extensions.tap.hasPendingTap()`，用于查询轻触是否仍在等待双击判定。`createLongPress()` 提供 `manager.extensions.longPress.isPending()`，用于查询长按计时器是否仍在等待触发。仅查询状态不会启动计时器，插件内部订阅与应用监听器均可触发按需计时。

`createMultiTap()` 可单独使用。与 `createLongPress()` 组合时，按 `[createLongPress(), createMultiTap()]` 注册。连击识别器会订阅 `longPress`，即使应用未提供 `onLongPress`，识别到长按也会清空连击计数。

## 动画播放

`one-touch/animation`

`createTimeline`、`delay`、`sequence`、`repeat`、`parallel`、`createAnimationController`、`animate`、`Timeline`、`FrameScheduler`、`AnimationOptions`、`PlaybackOptions`、`AnimationSample`

调用 `animate(sample, options)` 立即播放运动。

```ts
import {
  animate,
  createAnimationController,
  createTimeline,
  delay,
  parallel,
  repeat,
  sequence,
} from 'one-touch/animation'
import { createSpring, createTween } from 'one-touch/physics'

const slide = animate(createSpring(0, 100), {
  onUpdate: ({ value }) => console.log(value),
})
slide.pause()
slide.resume()

const fade = createTimeline(createTween(0, 1, { duration: 200 }), ({ value }) =>
  console.log(value),
)
const group = sequence(delay(100), parallel(fade, delay(300)))
const player = createAnimationController(repeat(group, 2))
player.play()

function dispose() {
  slide.cancel()
  player.cancel()
}
```

## 几何约束

`one-touch/constraints`

`composeConstraints`、`restrictSize`、`snapToGrid`、`snapToAnchors`、`snapToGuides`、`snapToAngles`、`restrictBounds`、`restrictAxis`、`restrictLine`、`restrictCircle`、`restrictCircumference`、`restrictPath`、`restrictPolygon`、`Constraint`、`Axis`、`Size`、`SizeOptions`

约束函数 `Constraint<T>` 的输入与输出类型相同。`composeConstraints(...constraints)` 从左到右依次应用约束，未传参数时返回原值。将边界限制放在最后，可以避免吸附后的位置超出允许范围。

```ts
import {
  composeConstraints,
  restrictAxis,
  restrictBounds,
  snapToGrid,
} from 'one-touch/constraints'

const constrain = composeConstraints(
  restrictAxis('x', { x: 0, y: 12 }),
  snapToGrid({ x: 10 }),
  restrictBounds({ x: 0, y: 0, width: 95, height: 40 }),
)
constrain({ x: 98, y: 22 }) // { x: 95, y: 12 }
```

## 轨迹处理与列表交互

从 `one-touch/path` 导入 `getPathLength`、`getPathBounds`、`getPathDirection`、`isClosedPath` 和 `getSignedArea` 测量轨迹。用 `getClosestPoint` 和 `getPointAtLength` 查询位置。绘制笔迹时可依次调用 `resamplePath`、`simplifyPath` 和 `smoothPath`。

从 `one-touch/interactions` 导入 `createSelection`、`createAlignment` 和 `createSortable` 计算框选、参考线吸附和列表插入位置。从 `one-touch/physics` 导入 `createTween` 和 `createSpring2D`，按经过的毫秒数采样。

## 插件注册顺序

默认预设通过顶层字段配置内置手势。`options` 只配置追加的插件，例如 `{ plugins: [edge], pan: { threshold: 8 }, options: { edge: { width: 32 } } }`。

默认派发顺序为 `tap`、`longPress`、`pan`、`swipe`、`pinch`、`rotate`、`twoFingerPan`、`transform`、`multiTouch`。通过 `only` 选择其中一部分，传入 `[]` 跳过全部内置识别器。`plugins` 始终按声明顺序追加。重复名称、未知名称、非数组值和未选中识别器的阈值配置会抛错。`singleTap` 和 `doubleTap` 是 `tap` 的事件。要配置双击，请选择 `tap` 并传入顶层 `doubleTap`。

`createGesture`、`createBasicGesture` 和 `createDefaultPlugins` 将 `options.plugins` 排在选中的内置插件之后，按完整顺序校验。使用 `createManager` 可自行指定全部插件。必需依赖和已安装的可选依赖都须先于使用方注册。直接传入数组字面量，或用 `as const` 保留元组。TypeScript 会检查整个元组中的事件名与回调名冲突，包括预设内置插件。管理器在执行 `setup` 前校验动态数组和插件对象引用。

React、Vue、Angular、Solid、React Native 的绑定和直接调用 Svelte action 的返回值都提供 `gesture`。`gesture.subscribe(name, listener)` 和 `gesture.once(name, listener)` 按插件元组推导事件名和载荷，两者均返回取消订阅函数。`gesture.extensions` 按插件名提供当前实例的扩展，例如 `gesture.extensions.tap?.hasPendingTap()`。

挂载前可以订阅。配置变更重建管理器时保留订阅，`once` 在首次调用前移除监听器。卸载时清除订阅。挂载前、插件缺席或卸载后，对应扩展为 `undefined`。重建成功后请重新读取扩展。若新插件安装失败，绑定会抛出原始异常。组件仍挂载时，原实例的触点、回调、订阅和定时器保持有效。

## one-touch/spatial

按点、区域或距离查询矩形。

- **函数** `createSpatialIndex`
- **类型** `SpatialIndex`

`createSpatialIndex<Id = string>(cellSize = 64)` 返回 `SpatialIndex<Id>`。网格间距须为有限正数，建议接近常见对象的尺寸。坐标、宽高使用同一坐标系，数值须有限，宽高非负。点查询和矩形查询通过网格筛选候选对象。查询区域过大或网格下标超出安全整数范围时，这两种查询会遍历全部对象。

`insert(id, rect)` 复制矩形，`update(id, rect)` 替换矩形并保留插入顺序。重复插入或更新未知标识会抛出异常。`remove(id)` 返回是否移除成功。读取 `size` 获取对象数量，调用 `clear()` 清空索引。

`queryPoint(point)` 包含边界，`queryRect(rect)` 要求相交面积大于零。两者均按插入顺序返回去重后的标识。

`nearest(point, radius = Infinity)` 按查询点到候选矩形最近点的欧氏距离比较。半径非负且包含上限。查询点位于矩形内时距离为零。距离相同时优先返回最早插入的对象，未命中时返回 `undefined`。

即使省略半径，`nearest` 也会从查询点附近的非空网格列和行向外搜索，跳过空白区域。找到更近的对象后，搜索范围随之缩小。跨多个网格单元的对象只计算一次距离。覆盖单元过多或网格下标超出安全整数范围的对象会在每次查询时单独检查。

```ts
import { createSpatialIndex } from 'one-touch/spatial'

const index = createSpatialIndex()
const card = { x: 0, y: 0, width: 40, height: 20 }
index.insert('card', card)
index.queryPoint({ x: 40, y: 10 }) // ['card']
index.update('card', { ...card, x: 80 })
index.queryRect(card) // []
index.nearest({ x: 0, y: 0 }) // 'card'
index.nearest({ x: 75, y: 0 }, 5) // 'card'
index.remove('card') // true
```

## one-touch/ink

生成压感笔迹、检测橡皮擦命中并回放。

- **函数** `createStroke`、`getStrokeOutline`、`hitTestStroke`、`replayStroke`
- **类型** `InkSample`、`StrokePoint`、`BrushOptions`

`createStroke(samples, options?)` 将 `InkSample[]` 转为 `StrokePoint[]`。每个点包含有限的局部坐标 `x`、`y`，非递减的毫秒时间戳 `time` 和笔画直径 `width`。输入压感 `pressure` 取值为 0 到 1，默认 0.5。空输入返回空数组。

`BrushOptions` 默认为 `{ minWidth: 1, maxWidth: 6, speedScale: 1, taper: 0, smooth: true }`。三角滤波保留首尾位置。直径按 `pressure / (1 + speed / speedScale)` 在最小值与最大值之间插值，要求最大值不小于最小值且两者非负。速度单位为坐标单位每毫秒，首点及时间戳相同的相邻点按零速处理。`speedScale` 须为正数。`taper` 为非负距离，正值使首尾在该距离内渐变至零，静止点保留原直径。采样稀疏时会在渐变边界插入插值点。数值选项均须有限。

将 `getStrokeOutline(stroke)` 返回的多边形闭合并按非零环绕规则填充，保留交叉处的笔迹。端点用折线近似半圆，连续重合点取最大直径。`hitTestStroke(stroke, center, radius = 0)` 检测非负半径的圆形橡皮擦是否接触同一填充区域或边界。`replayStroke(stroke, elapsed)` 接收自首点起经过的非负毫秒数，保留同时刻的所有点，并在相邻采样点间插值计算位置与直径。

```ts
import {
  createStroke,
  getStrokeOutline,
  hitTestStroke,
  replayStroke,
} from 'one-touch/ink'

const stroke = createStroke([
  { x: 0, y: 0, time: 100, pressure: 0.4 },
  { x: 10, y: 0, time: 120, pressure: 1 },
])
const frame = replayStroke(stroke, 10)
getStrokeOutline(frame)
hitTestStroke(stroke, { x: 5, y: 0 }, 2) // true
```

## one-touch/scroll

分配嵌套滚动位移并传递惯性。

- **函数** `createScroll`、`scrollBy`、`createScrollInertia`
- **类型** `ScrollState`、`ScrollResult`

`createScroll(content, viewport, offset = 0)` 创建单轴 `ScrollState`，其中 `max = Math.max(0, content - viewport)`，初始偏移限制在 [0, max]。内容长度和视口长度均须为有限非负数。双轴滚动分别维护两组状态。

`scrollBy(states, delta)` 从内到外分配带符号的增量，正值朝末端移动。返回的 `ScrollResult` 包含新状态 `states`、未消耗位移 `remaining` 和当前方向上下一次可滚动的层级索引 `activeIndex`。增量为零或全部到达边界时索引为 −1。下一次拖动传入上次返回的状态。

`createScrollInertia(states, velocity, options?)` 保存释放时的位置，速度单位为布局单位每毫秒。沿用物理包的 `DecayOptions`，摩擦系数 `friction` 默认每毫秒 0.005，停止速度 `restSpeed` 默认每毫秒 0.01 个布局单位，两者均须为有限正数。采样时传入释放后经过的非负毫秒数，累计位移跨层分配，衰减过程连续。结果额外包含速度 `velocity` 和完成标记 `isDone`。完成或收到新输入时停止采样。宿主负责应用偏移并调度帧。

```ts
import { createScroll, scrollBy, createScrollInertia } from 'one-touch/scroll'

const inner = createScroll(120, 100, 15)
const outer = createScroll(500, 100)
const drag = scrollBy([inner, outer], 12)
drag.states.map(state => state.offset) // [20, 7]
const sample = createScrollInertia(drag.states, 1)
sample(16).activeIndex // 1
```

调用 `gesture.disable(name)` 或 `gesture.enable(name)` 控制单个插件。`gesture.disable()` 会取消当前会话并清理待执行任务。`gesture.enable()` 从下一次按下开始接收输入。管理器重建后保留各插件的启用状态。挂载后调用 `gesture.updateOptions(patch)` 按插件名更新配置，例如预设支持 `gesture.updateOptions({ pan: { threshold: 8 } })`。配置变化会取消当前手势并重新安装插件，保留订阅。补丁仅作用于当前管理器，未挂载时忽略。需要跨重建保留的配置请写入框架选项。

## 查询已安装的插件

管理器的三个查询方法返回独立的只读快照。查询不会重新执行 `setup` 或 `resolveOptions`，也不会中断当前手势。

- `getPlugins()` 按注册顺序列出 `name`、`events`、`protocol` 和 `meta`，包括已禁用的插件。`meta.version` 表示插件发布版本，`protocol` 对应 `PLUGIN_PROTOCOL`。`meta.description` 和 `meta.tags` 由插件作者提供。
- `getDependencyGraph()` 的 `nodes` 按注册顺序列出插件名。`edges` 从 `consumer` 指向 `provider`，每个插件先列出必需依赖，再列出可选依赖。未安装的可选依赖保留在边中，`required` 和 `installed` 均为 `false`。
- `getPluginOptions(name)` 只接受已注册的名称。返回值中，`defaults` 为插件默认值，`factory` 为工厂参数，`overrides` 为管理器显式配置，`resolved` 为传给 `setup` 的最终值。

字段可能缺失，读取前请检查是否为 `undefined`。快照仅复制数组和对象自身可枚举的数据字段，保留循环引用。函数、访问器、类型化数组和 `DataView` 的快照值为 `undefined`，插件仍收到原始配置。

## 插件生命周期追踪

同时传入 `trace` 和 `lifecycleNow: () => performance.now()` 可开启插件计时。缺少任一选项时，管理器跳过计时。通过 `entry.kind === 'lifecycle'` 筛选记录，读取插件名 `plugin`、阶段 `phase`、执行结果 `outcome`、逻辑时间 `timeStamp` 和耗时 `durationMs`。

从 `one-touch/devtools` 或 `@one-touch/devtools` 导入 `createDebugger`。将 `inspector.trace` 传给管理器后，调用 `inspector.getPluginStats(manager.getPlugins())` 按注册顺序查看各插件、各阶段的调用次数 `count`、总耗时 `totalMs`、平均耗时 `meanMs`、第 95 百分位数 `p95Ms` 和最大耗时 `maxMs`。耗时单位为毫秒。 详见[计时范围与嵌套调用](../packages/devtools.md#插件生命周期追踪)。

## 插件调试记录

在插件的输入钩子或 `schedule` 回调中调用 `debug(label, value)`。从 `one-touch/plugin` 或 `@one-touch/plugin` 导出的 `PluginDebugValue` 支持字符串、数字、布尔值和 `null`。管理器忽略非有限数字和对象。未配置 `trace` 时不生成调试记录。

在 `trace(entry)` 中用 `entry.kind === 'debug'` 缩小 `GestureTrace` 的类型，读取插件名 `plugin`、测量名称 `label`、标量 `value` 和逻辑时间 `timeStamp`（毫秒）。调试记录按调用顺序同步发送，不触发手势事件或改变竞争结果。

## one-touch/accessibility

键盘操作、焦点管理、状态播报与减少动态效果。

- **函数** `createKeyboardDrag`、`createKeyboardResize`、`createKeyboardSort`、`createKeyboardNavigation`、`createFocusManager`、`createAnnouncer`、`createReducedMotion`
- **类型** `KeyboardChange`

### 键盘编辑

每个控件使用独立实例。`createKeyboardDrag(step, options?)` 和 `createKeyboardResize(step, options)` 复用 `@one-touch/interactions` 的移动与尺寸约束。步长使用正的本地坐标单位，调整尺寸时指定操作边。`createKeyboardSort(count, columns)` 按行优先顺序返回源索引和最终插入索引。纵向列表使用一列。

调用 `handle(key, input, repeat?)`，传入矩形或排序索引。空格或回车记录初始值，方向键预览，再次按空格或回车提交。Escape 或 `cancel()` 恢复初始值。处理成功时返回 `KeyboardChange`，包含 `initial`、`value` 和 `phase`（`start`、`preview`、`commit`、`cancel`）。忽略 undefined 结果。预览时更新显示，提交时保存数据。

### 焦点与反馈

- `createKeyboardNavigation(count, columns, disabled?)(index, key)` 沿行或列移动，跳过禁用索引，到达边界时保持原位。Home 和 End 定位到首尾可用项。其他按键返回 undefined。
- `createFocusManager(count, columns, focus, disabled?)` 管理单个 Tab 停靠点。渲染时读取 `tabIndex(i)`，原生焦点变化时调用 `sync(i)`，导航键交给 `handle(key)`。宿主通过回调将焦点移到新目标。没有可用项时 `index` 为 −1。布局或禁用列表变化时重新创建实例。
- `createAnnouncer(publish)` 将本地化文本发送到宿主的实时播报区域，跳过连续重复消息。传入空字符串可清空内容。`createReducedMotion(readPreference)` 每次调用时读取宿主偏好，返回零或原始毫秒数。时长为零时直接应用最终状态。

浏览器中可用 `one-touch/dom` 的 `bindKeyboard` 绑定有名称且可聚焦的控件。保留 Tab 导航与原生激活行为。失焦时取消，卸载时移除监听器。

```ts
import { createKeyboardSort, createAnnouncer } from 'one-touch/accessibility'

const sort = createKeyboardSort(4, 1)
const announce = createAnnouncer(console.log)
sort.handle(' ', 0)
sort.handle('ArrowDown', 0)
const result = sort.handle('Enter', 0)
if (result?.phase === 'commit') announce(String(result.value + 1)) // 2
```

## 几何、运动与交互

- `one-touch/math` — `add`、`subtract`、`multiply`、`normalize`、`dot`、`cross`、`containsCirclePoint`、`containsPolygonPoint`、`getClosestPointOnSegment`

- `one-touch/physics` — `createSnap`、`createFriction`、`createBounce`、`createFollow`、`SnapOptions`、`BounceOptions`

- `one-touch/interactions` — `createLasso`、`createGroupTransform`、`createReorder`、`createPathDrag`、`createJoystick`、`createRange`、`createAutoScroll`、`JoystickOptions`、`RangeOptions`
