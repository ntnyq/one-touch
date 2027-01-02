# @one-touch/plugin

向 [Vue](vue.md) 或 [React](react.md) 的 `useGesture` 传入 `plugins` 时，复用插件定义对象。每次挂载独立执行 `setup`，服务端渲染跳过初始化。

在 `setup` 返回的钩子中用 `blockNative` 声明插件需要接管的原生行为。例如 `blockNative: { panX: true }` 将横向拖动留给插件。可根据解析后的配置生成声明。省略的字段不限制浏览器行为。

## 导出

以下成员可从 `@one-touch/plugin` 或 `one-touch/plugin` 导入。

- **函数** [`definePlugin`](../api/plugin.md#define-plugin)、[`event`](../api/plugin.md#event)
- **常量** [`PLUGIN_PROTOCOL`](../api/plugin.md#plugin-protocol)
- **类型** [`AdvancedOptions`](../api/plugin-options.md#advanced-options)、[`Edge`](../api/plugin-options.md#edge)、[`BuiltinOptions`](../api/plugin-options.md#builtin-options)、[`EventName`](../api/plugin-registry.md#event-name)、[`GestureEventMap`](../api/plugin-registry.md#gesture-event-map)、[`GestureExtensionMap`](../api/plugin-registry.md#gesture-extension-map)、[`GestureOptionsMap`](../api/plugin-registry.md#gesture-options-map)、[`GesturePlugin`](../api/plugin.md#gesture-plugin)、[`GesturePluginMap`](../api/plugin-registry.md#gesture-plugin-map)、[`MotionEvent`](../api/motion-events.md#motion-event)、[`PinchEvent`](../api/motion-events.md#pinch-event)、[`PluginContext`](../api/plugin-context.md#plugin-context)、[`PluginDebugValue`](../api/plugin-context.md#plugin-debug-value)、[`PluginDefinition`](../api/plugin.md#plugin-definition)、[`PluginDependency`](../api/plugin.md#plugin-dependency)、[`PluginHooks`](../api/plugin-context.md#plugin-hooks)、[`PluginMeta`](../api/plugin.md#plugin-meta)、[`RotateEvent`](../api/motion-events.md#rotate-event)、[`TransformEvent`](../api/motion-events.md#transform-event)、[`TwoFingerPanEvent`](../api/motion-events.md#two-finger-pan-event)

以下成员仅由 `@one-touch/plugin` 导出。

- **常量** [`CALLBACK_PREFIX`](../api/plugin-context.md#callback-prefix)、[`POINTER_COUNT`](../api/plugin-options.md#pointer-count)、[`EDGE`](../api/plugin-options.md#edge-constant)、[`AXIS`](../api/plugin-options.md#axis)、[`DIRECTION`](../api/plugin-options.md#direction)、[`VELOCITY_MODE`](../api/plugin-options.md#velocity-mode)
- **类型** [`CallbackName`](../api/plugin-context.md#callback-name)、[`GestureCallbacks`](../api/plugin-context.md#gesture-callbacks)

`definePlugin` 接收 `PluginDefinition`，返回带有协议版本 `PLUGIN_PROTOCOL`（值为 1）的 `GesturePlugin`。`CALLBACK_PREFIX` 的值为 `'on'`，`POINTER_COUNT.single` 和 `POINTER_COUNT.pair` 分别为 1 和 2。`CallbackName<'tap'>` 推导为 `'onTap'`，`GestureCallbacks<Events>` 将事件数据类型映射为可选回调。

已有的 `AdvancedOptions` 对象可以省略 `multiFingerTap`、`multiFingerLongPress` 和 `multiFingerPan`。三项配置均可通过 `pointers` 指定触点数。注册后，`GestureEventMap` 为 `multiFingerTap` 和 `multiFingerLongPress` 提供 `GestureFrame`，为 `multiFingerPanStart`、`multiFingerPan`、`multiFingerPanEnd` 和 `multiFingerPanCancel` 提供 `MotionEvent`。

管理器设置 `pointerCancel: 'contact'` 后，局部取消会触发插件的 `onFrame` 和管理器的 `onInput`。`onCancel` 和会话清理只在整场取消时执行。

## 插件局部类型

使用 `definePlugin` 时，可通过事件对象声明插件局部类型。每个 `event<T>()` 声明一个事件的载荷类型，TypeScript 据此检查 `emit`、回调参数、`subscribe` 和 `once`。事件标记仅用于类型推导，运行时不校验载荷。

```ts
import { createManager } from 'one-touch/manager'
import { definePlugin, event } from 'one-touch/plugin'

const counter = definePlugin({
  name: 'counter',
  defaults: { initial: 0 },
  events: { increment: event<{ count: number }>() },
  setup({ options, emit }) {
    let count = options.initial
    return {
      extension: { read: () => count },
      onStart() {
        emit('increment', { count: ++count })
      },
    }
  },
})

const manager = createManager({
  plugins: [counter],
  options: { counter: { initial: 3 } },
  onIncrement({ count }) {
    console.log(count.toFixed())
  },
})
manager.extensions.counter.read() // 3
manager.updateOptions({ counter: { initial: 5 } })
manager.extensions.counter.read() // 5
manager.destroy()
```

管理器从 `defaults` 和工厂 `options` 推导可覆盖的配置。配置解析时可以直接读取有明确默认值的字段。`enabled`、`apply` 和 `setup` 接收 `resolveOptions` 的返回类型。通过 `setup` 返回的 `extension` 按插件名访问实例方法。配置变更后管理器会重新安装插件，需要重新读取扩展实例。

跨模块共享类型或需要按原生输入类型推导事件载荷时，可以继续使用事件名数组，按需合并声明 `GestureEventMap`、`GestureOptionsMap`、`GestureExtensionMap` 和 `GesturePluginMap`。两种插件可以注册到同一个管理器，局部事件不会加入全局 `EventName` 联合类型。

## 示例

在 `GestureOptionsMap` 中以插件名声明配置类型。注册后，`frameLogger` 和 `pan` 都在 `options` 中配置。观察插件通过 `setup({ options })` 读取自己的日志前缀。

```ts
import { createManager } from 'one-touch/manager'
import { definePlugin } from 'one-touch/plugin'
import { createPan } from 'one-touch/recognizers'

declare module 'one-touch/plugin' {
  interface GestureOptionsMap {
    frameLogger: { prefix: string }
  }
}

const frameLogger = definePlugin({
  name: 'frameLogger',
  events: [],
  setup({ options }) {
    return {
      onFrame(frame) {
        console.log(options?.prefix ?? 'input', frame.type, frame.timeStamp)
      },
    }
  },
})

const manager = createManager({
  plugins: [frameLogger, createPan()],
  options: {
    frameLogger: { prefix: 'canvas' },
    pan: { threshold: 12 },
  },
})
```

## 识别器上下文

`definePlugin` 支持以下配置和元数据字段。

- `defaults` 声明局部配置或 `GestureOptionsMap` 中的默认字段。解析时配置对象和有明确默认值的字段均可直接读取。
- 管理器在每次安装时、调用 `setup` 前同步调用一次 `resolveOptions(options)`。返回值决定 `context.options` 的值和类型。省略解析函数时直接传入合并结果。更新时解析抛错，原实例继续使用旧配置。
- `meta` 的类型为 `PluginMeta`，可提供 `description`、`version` 和只读字符串数组 `tags`。插件版本独立于 `PLUGIN_PROTOCOL`。

声明 `defaults` 的插件按字段浅合并普通对象。优先级从低到高依次为 `defaults`、工厂 `options`、管理器同名配置、`updateOptions()` 补丁。值为 `undefined` 的字段会跳过，`0` 和 `false` 会保留，嵌套值默认整体替换。`tap` 插件通过 `mergeOptions` 分别合并 `tap.doubleTap.interval` 和 `tap.doubleTap.distance`。未声明 `defaults` 时，创建管理器时传入的同名配置仍整体替换工厂配置，后续补丁仍浅合并普通对象。

`setup(context)` 接收 `PluginContext` 并返回 `PluginHooks`。可选的 `reset` 和 `destroy` 分别用于重置会话状态和释放资源。

在 `setup` 中保存实例状态。用 `isEventNeeded(name)` 检查事件是否有订阅者或参与竞争。用 `emit` 发送已声明事件，使用 `schedule` 安排延时任务。返回的取消函数可重复调用。识别器在激活前可用 `fail()` 退出当前会话的竞争。`getShared` 按初始化函数引用缓存数据，显式分组的各个识别器独立保存缓存。

自定义事件和实例方法见[插件接口](../develop/plugin-api.md)。[手势组合](../guide/composition.md)提供边缘拖动和普通拖动互斥的完整示例。

通过 `schedule` 安排可回放的定时任务。激活前可调用 `fail(reason?)` 说明退出原因，避免在原因中包含私密数据。 详见[录制、回放与调试](devtools.md)。

`AdvancedOptions` 按插件名提供进阶手势选项。`Edge` 由独立包常量 `EDGE` 的四个值推导。

## 会话筛选与输入钩子

`enabled` 默认为 `true`。设为 `false` 时仍执行 `setup`，可用 `manager.enable(name)` 启用插件。更新配置时保留管理器的启用状态。每次会话开始时，管理器对已启用的插件依次检查 `enabled(frame, options)` 和 `apply(frame, options)`。两者都可省略，接收首帧和解析后的配置。任一函数返回 `false` 时跳过后续检查，插件退出本次竞争、取消待执行任务并重置状态。下一次会话重新判断。

插件须在 `setup` 中订阅依赖事件，或返回输入钩子或扩展。首帧调用 `onStart`，移动调用 `onMove`，最后一个触点正常抬起调用 `onEnd`，取消时调用 `onCancel`。阶段钩子执行后，若分派仍在继续且插件未被淘汰，再调用可选的 `onFrame`。追加触点和部分抬指只调用 `onFrame`。

## 插件清理

在 `setup` 中同步注册清理函数。每次重置先执行返回的 `reset()`，再按注册顺序执行 `onReset(fn)` 的回调。销毁时先执行 `destroy()`，再按注册逆序执行 `onDispose(fn)` 的回调，每个注册项只执行一次。直接销毁会跳过重置，因此需要在两个阶段都执行的操作应分别注册。

获取资源后立即调用 `onDispose`。若 `setup` 抛错，管理器先释放当前插件已注册的资源，再逆序销毁先前安装的插件。清理出错时仍会执行后续回调，优先抛出原始安装或分派错误，否则抛出首个清理错误。`updateOptions()` 成功替换实例时会释放旧实例，安装失败时会释放新实例并保留原实例。

## 跨会话匹配

`tap`、`multiTap` 和 `doubleTapPan` 启用此选项，默认值为 `false`。设置 `shouldPreserveOnRelease: true` 后，若识别器在正常抬指时尚未发出事件，管理器会取消本轮任务并保留匹配历史。已胜出的上一轮仍可完成延迟确认。例如，随后开始的拖动不会取消前一次点击的 `singleTap`。调用 `cancel()`、`reset()` 或 `destroy()` 会清除所有待确认任务。

## 帧坐标与宿主坐标

插件使用管理器选定的坐标系读取 `frame.center` 和触点列表。`frame.rawEvent` 保留宿主事件的原始单位。名为 `mapPoint` 的插件通过 `options.mapPoint` 配置。

## 接入与升级

插件包与管理器包使用同一发布版本。`PLUGIN_PROTOCOL` 标识运行时协议版本，与 npm 包版本分别维护。

[发布检查与兼容性](../develop/release.md)

## 拖动意图与速度

仅 `@one-touch/plugin` 导出 `AXIS`（auto、x、y）和 `DIRECTION`（none、left、right、up、down），成员值与键名相同。

`pan.axis` 可选 `'auto'`（默认）、`'x'` 或 `'y'`。累计位移达到 `axisThreshold` 时比较两轴位移的绝对值，相等时选横轴。默认值 0 表示在达到 `threshold`（默认 8）时判断。初始主轴不匹配时，拖动退出本次竞争。两个阈值均满足后才触发 `panStart`。

`transform.shouldPreserveMotion` 默认为 `true`，触点变化时保留累计运动。设置为 `false` 后，触点变化时重新开始变换。

拖动事件的 `isIntentional` 为 `true`，`initialDirection` 记录首次判定的方向。自动模式下 `axis` 随累计位移更新。指定轴或设置 `shouldLockAxis: true` 时，主轴固定，`direction` 只取该轴上的帧间方向。`shouldLockAxis` 默认为 `false`。原始 `movement` 和 `delta` 保留两个分量。原生滚动仍由平台控制。

`MotionEvent.velocity` 和滑动判定沿用全程平均速度。`instantaneousVelocity` 为帧间速度，`speed` 为其大小，单位为坐标单位/ms。`direction` 表示帧间方向（`left`、`right`、`up`、`down` 或静止时的 `none`）。`releaseVelocity` 按帧间隔平滑，反向时重置对应分量。相邻两帧静止且间隔至少 60 ms 时归零。重复时间戳下瞬时速度为零，松手速度沿用上次估计。

## 多指事件

内置 `GestureEventMap` 中的 `multiTouchStart` 和 `multiTouchEnd` 均使用当前 GestureFrame，对应回调为 `onMultiTouchStart` 和 `onMultiTouchEnd`。

## 滑动与进阶手势

`swipe.direction` 可取 `left`、`right`、`up`、`down`，默认不限。`axis` 可取 `auto`（默认）、`x`、`y`。松手时按累计位移判断，横纵位移绝对值相等时选横轴。`maxAngle` 为偏离主轴的最大角度，取 0 到 45 度，默认 45 度。所有条件须同时满足。`minDuration` 默认 0 ms，不得超过 `maxDuration`，实际时长须大于零。

`twoFingerTap` 和 `multiFinger*` 支持 `maxPressInterval`，限制首指到末指按下的时间差。双指点击、多指点击、多指连续点击和多指滑动还支持 `maxReleaseInterval`，限制首指到末指抬起的时间差。两项均以毫秒为单位，包含边界，默认为 `Infinity`。

新增的 `AdvancedOptions` 可选字段包括`edgePan`、`flick`、`forcePress`、`multiFingerMultiTap`、`panHold`。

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
- `pan.filterTaps` 默认关闭。开启后，移动距离须严格超过共享的 `tap.tolerance` 才开始拖动。未共享点击状态时使用 10。`pan.velocityWindow` 仅控制拖动松手速度的平滑时间，默认 60 ms，0 表示关闭平滑。两个时间参数均须为有限非负数。
- `tap.minDuration` 默认 0 ms，包含边界且不得超过 `maxDuration`。同样适用于 `multiTap`、`doubleTapPan` 的首次点击、`twoFingerTap`、`multiFingerTap` 和 `multiFingerMultiTap`。多指点击从首指按下计时到末指抬起，连续点击逐次判断。
- `swipe.velocityMode` 默认 `'average'`，按全程平均速度判断。设为 `'release'` 后按松手速度判断。方向仍按累计位移判断，事件保留两种速度。

仅 `@one-touch/plugin` 导出 `VELOCITY_MODE`，可使用 `average` 和 `release`。

## 长按缩放与多指变换

`AdvancedOptions` 新增 `longPressZoom`（`delay`、`tolerance`、`distancePerDoubling`）和 `multiFingerTransform`（`pointers`、`maxPressInterval`）。`BuiltinEvents` 为两者提供开始、更新、结束和取消事件。前者提供 `origin`、`scale` 和 `deltaScale`，后者使用 `TransformEvent`。

## 单指轨迹识别

`AdvancedOptions` 的 `circle` 配置半径和闭合条件，`pathGesture` 配置有序模板与匹配误差。`BuiltinEvents` 的 `circle` 提供 `circleCenter`、`radius`、`clockwise`，`pathGesture` 提供 `pathLength` 和 `error`。

## 插件依赖与事件订阅

在 `definePlugin` 中用 `requires` 声明必需依赖，用 `optional` 声明可选依赖。将同一个插件对象排在使用方之前，TypeScript 会从对象推导 `getExtension(name)` 的返回值和 `subscribe(event, listener)` 的事件载荷。按名称引用自定义插件时，扩展类型来自 `GestureExtensionMap`，事件名来自 `GesturePluginMap` 或同名的已注册事件。

可选依赖缺席时，`getExtension(name)` 返回 `undefined`，`subscribe(event, listener)` 返回可重复调用的空操作函数。已注册的依赖都须排在使用方之前。直接传入 `plugins` 数组时，`createManager` 自动推导元组并检查必需依赖缺失、重复注册、依赖顺序以及事件名与回调名冲突。单独保存数组时可用 `as const` 保留顺序信息。管理器在运行时校验动态数组和插件对象引用。

从 `one-touch/plugin` 导入类型 `PluginDependency` 可标注依赖项。

```ts
import { createManager } from 'one-touch/manager'
import { definePlugin, event } from 'one-touch/plugin'
import { createLongPress, createTap } from 'one-touch/recognizers'

const tap = createTap()
const hold = createLongPress()
const clicks = definePlugin({
  name: 'clicks',
  requires: [tap],
  optional: [hold],
  events: { confirmed: event<number>() },
  setup({ getExtension, subscribe, emit }) {
    const state = getExtension('tap')
    const press = getExtension('longPress')
    subscribe('singleTap', frame => {
      if (!press?.isPending()) emit('confirmed', frame.center.x)
    })
    return { extension: { pending: state.hasPendingTap } }
  },
})

const manager = createManager({
  plugins: [tap, clicks],
  onConfirmed: console.log,
})
manager.extensions.clicks.pending()
manager.destroy()
```

管理器在执行任何 `setup` 前检查必需依赖缺失、重复、自引用、循环、顺序错误和同名对象不匹配。依赖按原顺序安装。仅在 `setup` 中订阅直接依赖的事件。事件通过竞争规则后，先通知应用监听器，再按订阅顺序同步通知符合条件的插件。禁用、会话筛选未通过或已被淘汰的插件会跳过通知。内部订阅计入 `isEventNeeded`，重置后保留。返回的取消函数可重复调用。安装失败、配置替换或销毁时自动移除对应实例的订阅。

## 插件注册顺序

显式注册插件时，通过 `options[name]` 传入覆盖项。`plugins`、`rules`、回调、时钟和追踪配置保留在顶层。注册 `pan` 后，可直接传入配置补丁，例如 `updateOptions({ pan: { threshold: 8 } })`。

按名称引用预设内部创建的插件。例如，声明 `requires: ['pan']` 后可调用 `subscribe('panEnd', listener)`。按名称依赖 `tap` 和 `longPress` 时，可通过 `getExtension` 分别读取 `hasPendingTap()` 和 `isPending()`。再次调用工厂函数会生成不同的插件对象。

## 插件调试记录

在插件的输入钩子或 `schedule` 回调中调用 `debug(label, value)`。从 `one-touch/plugin` 或 `@one-touch/plugin` 导出的 `PluginDebugValue` 支持字符串、数字、布尔值和 `null`。管理器忽略非有限数字和对象。未配置 `trace` 时不生成调试记录。

在 `trace(entry)` 中用 `entry.kind === 'debug'` 缩小 `GestureTrace` 的类型，读取插件名 `plugin`、测量名称 `label`、标量 `value` 和逻辑时间 `timeStamp`（毫秒）。调试记录按调用顺序同步发送，不触发手势事件或改变竞争结果。
