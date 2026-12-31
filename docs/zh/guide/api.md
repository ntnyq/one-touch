# API 参考

## 公开入口

各包页面列出了可导入的类型。仅使用类型时，请使用 `import type`。

各入口均提供 ESM 和类型声明。升级前请查看[发布检查与兼容性](../develop/release.md)。

| 导入路径                                                         | 函数、指令和常量                                                                                                                                                                                                                                                                                                                                           |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`one-touch`](../packages/one-touch.md)                          | `INPUT_TYPE`、`normalizeTouch`、`createGesture`                                                                                                                                                                                                                                                                                                            |
| [`one-touch/core`](../packages/core.md)                          | `createGesture`、`createSession`、`INPUT_TYPE`、`normalizeTouch`                                                                                                                                                                                                                                                                                           |
| [`one-touch/manager`](../packages/manager.md)                    | `createManager`、`createExclusiveRule`、`createRaceRule`、`createSequenceRule`、`createSimultaneousRule`、`createNestedGesture`                                                                                                                                                                                                                            |
| [`one-touch/plugin`](../packages/plugin.md)                      | `definePlugin`、`defineRecognizer`、`PLUGIN_PROTOCOL`                                                                                                                                                                                                                                                                                                      |
| [`one-touch/recognizers`](../packages/recognizers.md)            | `createBasicGesture`、`createDefaultPlugins`、`createLongPress`、`createPan`、`createPinch`、`createRotate`、`createSwipe`、`createTap`、`createTransform`、`createTwoFingerPan`、`createMultiTap`、`createTwoFingerTap`、`createMultiFingerSwipe`、`createLongPressPan`、`createDoubleTapPan`、`createEdgeSwipe`、`createPressRepeat`、`createMultiTouch` |
| [`one-touch/physics`](../packages/physics.md)                    | `clamp`、`rubberband`、`snap`、`createDecay`、`createSpring`、`createViewport`                                                                                                                                                                                                                                                                             |
| [`one-touch/math`](../packages/math.md)                          | `getAngle`、`getCenter`、`composeTransform`、`createCanvasMapper`、`getDistance`                                                                                                                                                                                                                                                                           |
| [`one-touch/dom`](../packages/dom.md)                            | `bindGesture`、`bindWheel`、`bindTrackpad`、`bindHover`、`consumeScroll`                                                                                                                                                                                                                                                                                   |
| [`one-touch/miniprogram`](../packages/miniprogram.md)            | `createTouchHandlers`、`bindMiniGame`                                                                                                                                                                                                                                                                                                                      |
| [`one-touch/vue`](../packages/vue.md)                            | `useGesture`、`usePluginGesture`、`vGesture`                                                                                                                                                                                                                                                                                                               |
| [`one-touch/react`](../packages/react.md)                        | `useGesture`、`usePluginGesture`                                                                                                                                                                                                                                                                                                                           |
| [`one-touch/devtools`](../packages/devtools.md)                  | `createRecorder`、`replay`、`createDebugger`、`inspectRecording`                                                                                                                                                                                                                                                                                           |
| [`@one-touch/bindings`](../packages/bindings.md)                 | `createBinding`、`createPluginBinding`                                                                                                                                                                                                                                                                                                                     |
| [`@one-touch/test-utils`](../packages/test-utils.md)             | `createGestureDriver`, `createInput`, `createTestClock`                                                                                                                                                                                                                                                                                                    |
| [`@one-touch/test-utils/dom`](../packages/test-utils.md)         | `createDOMDriver`                                                                                                                                                                                                                                                                                                                                          |
| [`@one-touch/test-utils/miniprogram`](../packages/test-utils.md) | `createMiniProgramDriver`, `createMiniGameDriver`                                                                                                                                                                                                                                                                                                          |
| [`@one-touch/test-utils/playwright`](../packages/test-utils.md)  | `createPlaywrightDriver`                                                                                                                                                                                                                                                                                                                                   |

开发框架适配器时直接安装 `@one-touch/bindings`。其余子路径都有对应的独立包。以下成员仅由独立包导出。

- `@one-touch/manager` `createLogicalClock`、`PluginRegistration`、`TRACE`
- `@one-touch/math` `TURN_DEGREES`
- `@one-touch/plugin` `CALLBACK_PREFIX`、`POINTER_COUNT`、`EDGE`、`AXIS`、`DIRECTION`、`CallbackName`、`GestureCallbacks`

给 `createGesture` 传入 `mapPoint` 后，手势使用场景坐标。从 `one-touch/math` 导入 `createCanvasMapper`。小游戏全局输入使用 `one-touch/miniprogram` 导出的 `bindMiniGame` 和类型 `MiniGameTarget`。 [平台兼容矩阵](../develop/compatibility.md)

直接安装 `@one-touch/miniprogram`，从包根目录复制 [transform.wxs](../packages/miniprogram.md#wxs) 或 [native.uts](../packages/miniprogram.md#uts) 到项目中，通过对应平台的工具链加载本地文件。

## 创建会话

- 从 `one-touch/core` 导入的 `createSession` 返回 `GestureInstance`，通过 `onInput` 接收输入帧。此入口的 `GestureOptions` 是 `CoreGestureOptions` 的别名。
- 根入口的 `createGesture` 和 `one-touch/recognizers` 的 `createBasicGesture` 安装默认插件，均返回 `GestureManager`。除会话方法外，还可使用 `subscribe(name, listener)` 和 `extensions`。
- `createManager({ plugins, rules })` 仅安装传入的插件。`rules` 可省略。按插件名在顶层传入配置。调用 `subscribe` 返回的函数可取消订阅。

`createGesture({ plugins: [edge], edge: { width: 32 } })` 在默认手势之后注册自定义插件。原有内置阈值仍可在顶层设置。事件、配置与实例扩展随注册列表推导，详见[插件接口](../develop/plugin-api.md)。

## 输入与会话

会话会冻结已接收的帧、中心点、两个触点列表、各触点及其笔数据。修改前请先复制所需数据。原始输入和 `rawEvent` 仍由调用方管理。

`mapPoint` 对两个列表中的每一项分别调用一次。同一 ID 在两个列表中的坐标可以不同。手动取消时复用已映射的坐标。

`bindGesture` 和 `bindMiniGame` 都会拒绝重复绑定同一目标和同一实例。重新绑定前请先解绑。多个实例可以共用同一目标。

为 `normalizeTouch` 传入第三个参数 `gesture.getState()?.points ?? []` 时，只保留本区域已跟踪的触点及本次 start 的新增触点。省略时复制全部活动触点。两个平台适配器均自动处理区域过滤。

`normalizeTouch(type, event, previous?)` 从 touches 和 changedTouches 复制 identifier、clientX、clientY 和可选的 force。通过 `createGesture<MyEvent>()` 指定 `frame.rawEvent` 的原始事件类型，手动取消时该字段为空。

`feed({ type, timeStamp, points, changedPoints })` 接收毫秒时间戳、变化后的全部活动触点和本次变化的触点。changedPoints 包括离开的触点，每个点包含数值 id、x、y。feed 同步返回与 onInput 相同的帧。触点按加入顺序排列。末帧优先使用离开触点的中心，缺失时沿用上一帧中心。isFirst 和 isLast 标识会话边界，duration 表示持续时间。

重复活动标识或非有限时间戳会抛出 RangeError。回退的时间戳按上一帧处理。空闲时的非 start 输入、空的 start 和 move 均返回 undefined。

| 方法                 | 行为                                 |
| -------------------- | ------------------------------------ |
| getState()           | 返回活动帧，空闲时返回 undefined     |
| cancel()             | 使用最近一帧时间取消会话并清除计时器 |
| reset()              | 静默清空状态和计时器                 |
| disable() / enable() | 取消并暂停输入 / 恢复接受新会话      |
| destroy()            | 永久停止处理并清除计时器             |

## 手势配置

创建管理器时，顶层同名配置整体替换插件工厂配置。后续调用 `updateOptions()` 时，普通对象按字段浅合并，包括原型为 `null` 的对象。嵌套值整体替换。

管理器使用宿主定时器时，调度超过 2,147,483,647 毫秒的任务会抛出 `RangeError`。注入的 `clock` 可支持更长的有限延迟。

识别器在初始化时校验并保存配置。创建管理器或调用 `updateOptions()` 时，无效配置会抛出 `RangeError`。更新失败时保留当前会话。调整已安装的识别器阈值请调用 `updateOptions()`。

- 距离、速度、移动容差、最长持续时间和激活阈值等比较参数接受非负数及正无穷。使用 `threshold: 0` 取消激活距离要求，使用 `threshold: Infinity` 阻止有限幅度的运动触发识别。
- 定时器延迟和 `doubleTap.interval` 须为非负有限数，`pressRepeat.interval` 须为正有限数。`multiTap` 和 `doubleTapPan` 的间隔仅用于比较时间戳，允许 `Infinity`。
- 捏合的 `minScale` 须为非负有限数，`maxScale` 须大于零且不小于 `minScale`，默认范围为 0 到 `Infinity`。变换的触点数上下限仅可取 1 或 2，且下限不得超过上限。
- `edgeSwipe.boundary` 接受任意有限坐标，包括负数。`multiTap.count` 须为正安全整数，`multiFingerSwipe.pointers` 须为至少 2 的安全整数。

| 配置与默认值                                                    | 回调                                                                     |
| --------------------------------------------------------------- | ------------------------------------------------------------------------ |
| tap.maxDuration 250 ms，tap.tolerance 10                        | 抬指后立即触发 onTap                                                     |
| doubleTap.interval 300 ms，doubleTap.distance 24                | 等待超时或下一次点击不匹配时触发 onSingleTap，匹配成功时触发 onDoubleTap |
| longPress.delay 500 ms，longPress.tolerance 10                  | onLongPress 接收最近一帧                                                 |
| pan.threshold 8                                                 | onPanStart、onPan、onPanEnd 或 onPanCancel                               |
| swipe.distance 30，swipe.velocity 0.3，swipe.maxDuration 500 ms | 抬指时触发 onSwipe                                                       |

移动达到拖动阈值后取消点击和待触发的长按。第二指加入后暂停单指识别，下一次会话恢复。拖动与滑动事件提供帧间位移 delta、从按下开始的累计位移 movement 和平均速度 velocity。速度单位为坐标单位/ms。拖动结束后可继续触发滑动。

## 双指手势与复合变换

| 配置与默认值                                                      | 回调                                                                         |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| pinch.threshold 0.02、minScale 0、maxScale Infinity               | onPinchStart、onPinch、onPinchEnd、onPinchCancel                             |
| rotate.threshold 3°                                               | onRotateStart、onRotate、onRotateEnd、onRotateCancel                         |
| twoFingerPan.threshold 8                                          | onTwoFingerPanStart、onTwoFingerPan、onTwoFingerPanEnd、onTwoFingerPanCancel |
| transform.minPointers 1、maxPointers 2、shouldPreserveMotion true | onTransformStart、onTransform、onTransformEnd、onTransformCancel             |

两指同时接触时，三个双指手势分别判断阈值。首次达到阈值的移动帧依次触发 Start 和更新，后续移动持续更新。抬指使触点少于两个时触发 End，替换触点、加入第三指或取消会话时触发 Cancel。新触点对独立计量。

- `scale` 从 1 起算，`deltaScale` 为相邻帧倍率。捏合阈值比较倍率与 1 的绝对差。可选的 `pinch.minScale` 和 `pinch.maxScale` 仅限制 pinch 输出，默认范围为 0 到 Infinity，设置时使用包含 1 的正数区间。
- `rotation` 为累计角度，顺时针为正。`deltaRotation` 取相邻帧的最短转角，跨越 ±180° 时连续，可累计多圈。两指距离小于 0.000001 个坐标单位时暂停缩放和旋转，恢复有效距离的首帧重设基准。
- 双指平移按中心计算。阈值比较累计位移长度，`velocity` 从两指配对时开始计算，单位为坐标单位/ms。
- `transform` 在触点数进入指定范围时触发 Start，后续帧直接更新，独立于双指阈值。上下限均可选 1 或 2。增加或替换触点时保留累计结果，忽略中心跳变。抬指时先合并两组触点计算最后一步，再以剩余触点为基准。`transformEnd` 也要应用最终矩阵。设置 `shouldPreserveMotion: false` 后，换指会结束或取消旧变换并重新开始。抬指离开范围时结束，超出上限或取消时取消。
- `translation` 与 `movement` 均为中心累计位移，排除换指导致的中心变化。围绕中心缩放或旋转也会影响矩阵偏移。渲染时使用完整的[六元矩阵](../packages/math.md)，详见[变换示例](../packages/one-touch.md)。

## 几何计算

`getDistance(a, b)` 计算直线距离。`getAngle(a, b)` 从屏幕水平向右方向顺时针计算角度，重合时返回零。`getCenter(points)` 返回算术平均位置，空集合返回 undefined。

需要区分拖动、滑动或长按时，参见[手势组合与自定义识别器](composition.md)。

## 拖动意图与速度

`pan.axis` 可选 `'auto'`（默认）、`'x'` 或 `'y'`。累计位移达到 `axisThreshold` 时比较两轴位移的绝对值，相等时选横轴。默认值 0 表示在达到 `threshold`（默认 8）时判断。初始主轴不匹配时，拖动退出本次竞争。两个阈值均满足后才触发 `panStart`。

拖动事件的 `isIntentional` 为 `true`，`initialDirection` 记录首次判定的方向。自动模式下 `axis` 随累计位移更新。指定轴或设置 `shouldLockAxis: true` 时，主轴固定，`direction` 只取该轴上的帧间方向。`shouldLockAxis` 默认为 `false`。原始 `movement` 和 `delta` 保留两个分量。原生滚动仍由平台控制。

`MotionEvent.velocity` 和滑动判定沿用全程平均速度。`instantaneousVelocity` 为帧间速度，`speed` 为其大小，单位为坐标单位/ms。`direction` 表示帧间方向（`left`、`right`、`up`、`down` 或静止时的 `none`）。`releaseVelocity` 按帧间隔平滑，反向时重置对应分量。相邻两帧静止且间隔至少 60 ms 时归零。重复时间戳下瞬时速度为零，松手速度沿用上次估计。

`createManager` 和根入口 `createGesture` 返回的管理器支持 `disable('pan')` 和 `enable('pan')`。参数为已注册的插件名，例如 `tap` 同时控制三种点击事件。改变启用状态会取消整个当前会话，清理所有待执行任务，并从下次按下生效。重复设置相同的插件状态会保留会话。`pause()` 和 `resume()` 分别等同于无参数的 `disable()` 和 `enable()`，保留单独禁用的插件。

`gesture.updateOptions({ pan: { threshold: 12 } })` 按已注册的识别器名称更新配置。普通对象按字段浅合并，例如原有的 `pan.axis` 会保留。注册 `tap` 后可用 `doubleTap` 更新双击条件。插件列表、组合规则、回调、时钟和坐标映射在创建时指定。通过 `subscribe()` 增减订阅。

字段值变化时，管理器取消当前会话，清除待确认的单击、长按等任务，下次按下时使用新配置。空更新和相同值保留会话。订阅、暂停状态和单独禁用的插件保持不变。管理器重新执行所有插件的 `setup`，更新后请从 `gesture.extensions` 重新读取扩展。

未知配置名会抛出异常。若新插件初始化失败，原配置和当前会话仍可使用。销毁后调用 `updateOptions()` 无效。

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

使用 `gesture.once(name, listener)` 订阅一次事件。默认预设在触点数量跨越双指阈值时调用 `onMultiTouchStart` 或 `onMultiTouchEnd`。从 `one-touch/physics` 导入 `createViewport`，从 `one-touch/manager` 导入 `createNestedGesture`，从 `one-touch/recognizers` 导入 `createMultiTouch`，从 `one-touch/devtools` 导入 `inspectRecording`。

在 `onInput` 中读取 `TouchPoint.pressure` 和可选的 `TouchPoint.pen`。触控笔的 `tiltX`、`tiltY`、`twist` 以度为单位，`tangentialPressure` 范围为 −1 到 1。DOM 适配器将缺失的笔轴读数设为 0。坐标映射、录制与回放保留这些字段。

从 `one-touch/dom` 导入 `bindTrackpad(target, listener, options?)`。回调接收 `TrackpadSample` 和原始 `WheelSample`。滚动时 `deltaX`、`deltaY` 以 CSS 像素为单位（行按 16、页按 800 换算），`scale` 为 1。触控板捏合或鼠标滚轮产生的 Ctrl + wheel 都按 `clientX`、`clientY` 为中心缩放，平移量为 0。将当前倍率乘以 `scale`。卸载时调用返回的解绑函数。

在 `createNestedGesture` 中，`accepts(frame, delta)` 可返回布尔值或本帧能消费的有符号位移。每个分量必须位于 0 和对应输入分量之间。若水平位置为 40 px，上限为 50 px，向右移动 30 px 时返回 `{ x: 10, y: 0 }`。子管理器收到边界移动和取消，父管理器从边界开始，同帧收到剩余 20 px。需要即时响应时将双方的 `pan.threshold` 设为 0。移交后保留已提交的位置，默认在下一次按下时重新选择优先级。调用 `cancel()` 会清除所有候选管理器的待执行任务。

从 `one-touch/dom` 或 `@one-touch/dom` 导入 `consumeScroll`。在滚动容器的候选项中使用 `accepts: (_, delta) => consumeScroll(element, delta, 'y')`。函数按手指主轴同步修改滚动位置，返回已消费的手指位移（CSS 像素）。省略轴时选择主轴，指定 `'x'` 或 `'y'` 时移交其他方向。滚动中忽略次轴抖动，到边界后将余量交给下一项。适用于滚动偏移非负、关闭平滑滚动的容器。手动协调时设 `touchAction: 'none'`，避免在回调中重复滚动。要让浏览器处理整个纵轴，按下前设 `pan-y` 并在路由的 `native` 回调中保留纵轴。

调用 `createNestedGesture(candidates, native, { reselectOnDirectionChange: true })` 后，反向移动或主轴变化时重新检查高优先级候选项。省略原生滚动判断时，第二个参数传 `undefined`。默认单向移交。若高优先级候选项都拒绝，父管理器继续处理。宿主接管后保持至松手。移交起始帧带 `isHandoff` 标记，避免误触点击和长按。重置会依次清理所有候选管理器，再抛出首个清理异常。

横纵位移相等时 `consumeScroll` 选择横轴。每个元素按轴累计小数像素，到达几何边界时才移交余量。将路由提供的原始位移对象直接传给各层容器。每次按下独立累计，父容器中途接管时也从当前滚动位置开始。静止帧保留余量，外部滚动后以新位置为准。独立调用时，每次按下先传一次零向量。

展开 Playground 的「识别器、组合规则与自定义插件」，启用 `travel`，指定轴和距离。单指沿指定轴首次达到阈值时触发一次。可逐项启停插件，按优先级选两个不同插件，对比 `race`、`exclusive`、`sequence` 和 `simultaneous`。JSON 保存规则和配置。生成的 Vitest 文件内嵌插件，并断言参数、顺序和时间。要调试自己的识别逻辑，可修改 `examples/vanilla/inspectPreset.ts` 后重新构建。导入的 JSON 仅选择已注册的代码。回放保留 `isHandoff`。

## 输入校验与恢复

`points` 和 `changedPoints` 的 x、y 必须是有限数，最后抬起的触点也适用。直接调用 `feed` 时，非有限坐标或时间戳会在调用 `mapPoint` 前抛出 `RangeError`。映射结果也必须是有限坐标。两个列表可包含同一 ID，活动列表内的 ID 须唯一。基础会话在校验失败时保留上一有效帧，`onInput` 抛错时已接收当前帧。可沿用现有触点继续输入，或调用 `reset()` 清空会话。

`normalizeTouch` 要求时间戳、坐标、ID 和提供的压力值均为有限数。每个列表的长度须为非负安全整数，列表内的 ID 须唯一。事件、列表或触点缺失也会导致校验失败。无效的 `start` 和 `move` 会生成空输入，会话忽略该输入并保留上一帧。无效的 `end` 和 `cancel` 会生成空取消帧，沿用上一中心，管理器清理待确认的识别任务。`rawEvent` 保留宿主事件。插件或回调抛错时，管理器清理会话并重新抛出原异常。

## 会话终止

绑定使用 `Object.is` 比较普通插件配置对象的第一层字段。更新嵌套对象或数组时请传入新引用。原地修改嵌套值会保留当前安装的插件。

正常结束时提交结果，待确认的 `singleTap` 仍可触发。主动取消和宿主取消用于回滚已开始的操作。`disable()` 和 `pause()` 先取消再暂停，`enable()` 或 `resume()` 后从新按下开始。`manager.updateOptions()` 的有效变更先由旧订阅处理取消，再替换运行时。无效配置保留原会话。

`reset()` 和 DOM 解绑静默清理待执行任务，实例可以复用。`destroy()` 永久停止输入并静默清理。重复清理安全。小游戏解绑移除监听后在 finally 中调用 `cancel()`。

更换回调、调整选项字段顺序或用新数组按原顺序传入相同插件实例时，保留触点和计时器。替换 `mapPoint`、插件实例或阈值时，绑定会静默重建管理器。插件和规则的顺序参与比较。切换浏览器目标会静默重置旧绑定。需要回滚界面时，在解绑前调用 `gesture.cancel()`。

基础会话在映射抬起或取消事件的坐标时抛错，`bindGesture` 会静默清空旧触点并重新抛出原异常。若会话已接收部分抬指帧，随后 `onInput` 抛错，剩余触点仍保持活动状态。

## 滚轮与鼠标输入

`bindWheel` 和 `bindTrackpad` 的第三个参数为 `WheelOptions`，默认使用被动监听。已有回调若需阻止滚动，升级时传入 `{ passive: false }`，并且仅在 `event.cancelable === true` 时调用 `event.preventDefault?.()`。

鼠标拖动期间，元素或窗口失焦、打开上下文菜单，或移动事件的 `buttons` 明确显示主键已松开时，绑定器取消会话并释放捕获。缺少 `buttons` 时跳过按键判断，触控笔和触摸输入也跳过该判断。

## 工厂函数选择

只处理输入帧时，从 `one-touch/core` 导入 `createSession` 和 `CoreGestureOptions`。核心入口保留 `createGesture` 和 `GestureOptions` 兼容别名。根入口的 `createGesture` 安装默认预设。需要选择识别器时，从 `one-touch/manager` 导入 `createManager`。

React 和 Vue 的 `useGesture` 使用默认预设。用 `usePluginGesture` 按需注册时，传入引用稳定的 `plugins` 元组。`PluginGestureOptions` 根据元组推导回调和组合规则名称。按默认阈值，仅注册 Tap 时移动 9 px 仍可触发点击。加入 Pan 后，中间移动事件可使点击失效。
