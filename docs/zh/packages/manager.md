# @one-touch/manager

使用 [Vue](vue.md) 或 [React](react.md) 时，直接向 `useGesture` 传入 `rules`。规则内容相同的组件更新会保留当前竞争结果。

`reset()` 和 `destroy()` 会尝试取消所有定时器并清理全部插件，再抛出第一个异常。追踪回调的异常不会覆盖更早的异常。重置抛错后仍可开始新会话，销毁后管理器永久停用。

调用 `observeNativeBehavior(listener)` 立即读取已启用插件的限制。任一插件声明 `true` 即保留对应操作。启停插件、暂停或恢复管理器、成功替换配置后会重新汇总。调用返回的函数停止订阅，销毁管理器时自动清理。

## 导出

以下成员可从 `@one-touch/manager` 或 `one-touch/manager` 导入。

- **函数** [`createManager`](../api/manager.md#create-manager)、[`validatePlugins`](../api/registrations.md#validate-plugins)、[`createNestedGesture`](../api/manager.md#create-nested-gesture)、[`createExclusiveRule`](../api/composition.md#create-exclusive-rule)、[`createRaceRule`](../api/composition.md#create-race-rule)、[`createSequenceRule`](../api/composition.md#create-sequence-rule)、[`createSimultaneousRule`](../api/composition.md#create-simultaneous-rule)
- **类型** [`GestureClock`](../api/manager.md#gesture-clock)、[`GestureTrace`](../api/manager.md#gesture-trace)、[`CompositionRule`](../api/composition.md#composition-rule)、[`GestureManager`](../api/manager.md#gesture-manager)、[`ManagerOptions`](../api/manager.md#manager-options)、[`PluginDiagnostic`](../api/registrations.md#plugin-diagnostic)

以下成员仅由 `@one-touch/manager` 导出。

- **函数** [`createLogicalClock`](../api/manager.md#create-logical-clock)
- **类型** [`CheckedPlugins`](../api/registrations.md#checked-plugins)、[`PluginRegistration`](../api/registrations.md#plugin-registration)、[`PluginInspection`](../api/registrations.md#plugin-inspection)、[`PluginEvents`](../api/registrations.md#plugin-events)
- **常量** [`TRACE`](../api/manager.md#trace)

`ManagerOptions` 描述配置，`GestureManager` 描述返回值。每条 `CompositionRule` 至少包含两个识别器。编写泛型适配器时，可用 `PluginRegistration` 约束插件类型。

管理器根据 `plugins` 元组推导 `updateOptions` 的配置、回调与 `once`、`subscribe` 的载荷以及 `extensions` 的实例方法。可从 `@one-touch/manager` 导入 `PluginEvents`，用 `PluginEvents<typeof plugin>['increment']` 读取插件声明的 `increment` 载荷类型。

动态组装列表时，可在 `createManager` 前调用 `validatePlugins(plugins, rules)`。通过[诊断码](../develop/plugin-api.md#registration-diagnostics)定位命名冲突、依赖缺失、对象引用不匹配、顺序错误、循环依赖和无效规则。校验保留原始输入，跳过配置解析和初始化。

管理器设置 `pointerCancel: 'contact'` 后，局部取消会触发插件的 `onFrame` 和管理器的 `onInput`。`onCancel` 和会话清理只在整场取消时执行。

## 示例

从 `one-touch/manager` 导入 `createManager`。每个交互区域创建一个实例。下面的配置允许双指缩放和旋转同时生效，拖动和长按由最先激活的识别器处理。

```ts
import {
  createManager,
  createRaceRule,
  createSimultaneousRule,
} from 'one-touch/manager'
import {
  createLongPress,
  createPan,
  createPinch,
  createRotate,
} from 'one-touch/recognizers'

const manager = createManager({
  plugins: [createPinch(), createRotate(), createPan(), createLongPress()],
  rules: [
    createSimultaneousRule('pinch', 'rotate'),
    createRaceRule('pan', 'longPress'),
  ],
})
const unsubscribe = manager.subscribe('pinch', event =>
  console.log(event.scale),
)
```

## 配置与生命周期

声明 `defaults` 的插件按字段浅合并普通对象。优先级从低到高依次为 `defaults`、工厂 `options`、管理器同名配置、`updateOptions()` 补丁。值为 `undefined` 的字段会跳过，`0` 和 `false` 会保留，嵌套值默认整体替换。`tap` 插件通过 `mergeOptions` 分别合并 `tap.doubleTap.interval` 和 `tap.doubleTap.distance`。未声明 `defaults` 时，创建管理器时传入的同名配置仍整体替换工厂配置，后续补丁仍浅合并普通对象。

管理器使用宿主定时器时，调度超过 2,147,483,647 毫秒的任务会抛出 `RangeError`。注入的 `clock` 可支持更长的有限延迟。

- `plugins` 决定可订阅的事件、回调、配置和 `extensions`。同一份插件列表可以传给多个管理器。
- `rules` 接收互不重叠的[组合规则](../guide/composition.md)。参数使用插件名，每个规则独立决定结果。
- 通过 `options` 按插件名配置手势。例如 `createManager({ plugins: [createPan()], options: { pan: { threshold: 12 } } })`。可以同时使用初始化回调和 `subscribe` 订阅。调用 `unsubscribe()` 取消上例的缩放订阅。
- `onInput` 在当前帧的识别器处理完成后执行。输入与生命周期方法见[核心会话](core.md)，异常和资源清理见[扩展协议](../develop/plugin-protocol.md)。

通过回放传入的 `clock` 控制插件定时器。可选的 `trace` 回调接收输入、事件、调试、失败、重置、销毁和可选的生命周期记录。 详见[录制、回放与调试](devtools.md)。

## 双击拖动优先

`createExclusiveRule('doubleTapPan', 'pan')` 让第二次按下后的拖动优先用于缩放。首次点击记录保留到下一次按下。普通拖动事件在高优先级识别器失败后分派。

## 分派前的坐标转换

`createManager({ plugins, mapPoint })` 在分派前转换坐标。插件和 `onInput` 收到同一帧。管理器保留 `mapPoint` 字段用于坐标转换。转换异常时，管理器清理会话和定时器，再抛出原异常。

## 接入与升级

将插件列表提取为变量时，使用 `const plugins = [createPan(), createPinch()] as const` 保留元组类型，使 `manager.subscribe` 可推导已注册事件。

[发布检查与兼容性](../develop/release.md)

## 运行时控制

`createManager` 和根入口 `createGesture` 返回的管理器支持 `disable('pan')` 和 `enable('pan')`。参数为已注册的插件名，例如 `tap` 同时控制三种点击事件。改变启用状态会取消整个当前会话，清理所有待执行任务，并从下次按下生效。重复设置相同的插件状态会保留会话。无参调用 `disable()` 禁用全部输入。调用 `enable()` 后接受新的按下事件，单独禁用的插件仍保持禁用。

`gesture.updateOptions({ pan: { threshold: 12 } })` 按已注册的识别器名称更新配置。普通对象按字段浅合并，例如原有的 `pan.axis` 会保留。注册 `tap` 后，调用 `updateOptions({ tap: { doubleTap: { distance: 16 } } })` 更新双击距离并保留原有间隔。插件列表、组合规则、回调、时钟和坐标映射在创建时指定。通过 `subscribe()` 增减订阅。

字段值变化时，管理器取消当前会话，清除待确认的单击、长按等任务，下次按下时使用新配置。空更新和相同值保留会话。订阅、暂停状态和单独禁用的插件保持不变。管理器重新执行所有插件的 `setup`，更新后请从 `gesture.extensions` 重新读取扩展。

未知配置名会抛出异常。若新插件初始化失败，原配置和当前会话仍可使用。销毁后调用 `updateOptions()` 无效。

## 逻辑时钟

仅 `@one-touch/manager` 导出 `createLogicalClock`。用 `clock.getTime()` 读取从 0 开始的毫秒数，`getPendingCount()` 和 `clear()` 用于查询和清空任务。遍历 `advanceTo(target)` 至结束可推进到绝对毫秒时间，每次迭代返回下个截止时间前的等待毫秒数。省略目标时执行至队列为空。单次最多执行 10000 个任务。

## 管理器优先级与订阅

对 `createNestedGesture(candidates, options?)` 的返回值绑定一次输入。按优先级从高到低传入独立的 { gesture, accepts? }。首次按下和每次移动时，accepts(frame, delta) 返回 false 会把本次会话移交给下一项。到达边界时原管理器收到取消，新管理器从上一帧坐标开始接收当前移动。移交时应保留已提交的位移。options.native(frame, delta) 返回 true 会将本次会话后续输入交给宿主。按下前设置 touch-action，例如用 pan-y 保留页面纵向滚动。销毁路由实例会重置各管理器，调用方仍需分别销毁管理器。

`gesture.once(name, listener)` 只接受已注册的事件名，返回取消订阅函数。监听器在调用前移除，抛错后也不会重复执行。

在 `createNestedGesture` 中，`accepts(frame, delta)` 可返回布尔值或本帧能消费的有符号位移。每个分量必须位于 0 和对应输入分量之间。若水平位置为 40 px，上限为 50 px，向右移动 30 px 时返回 `{ x: 10, y: 0 }`。子管理器收到边界移动和取消，父管理器从边界开始，同帧收到剩余 20 px。需要即时响应时将双方的 `pan.threshold` 设为 0。移交后保留已提交的位置，默认在下一次按下时重新选择优先级。调用 `cancel()` 会清除所有候选管理器的待执行任务。

调用 `createNestedGesture(candidates, { reselectOnDirectionChange: true })` 后，反向移动或主轴变化时重新检查高优先级候选项。需要由宿主处理滚动时，在同一对象中设置 `native`。默认单向移交。若高优先级候选项都拒绝，父管理器继续处理。宿主接管后保持至松手。移交起始帧带 `isHandoff` 标记，避免误触点击和长按。重置会依次清理所有候选管理器，再抛出首个清理异常。

移交时，路由在边界生成起始帧。自定义边缘识别器应在首帧检查 `isHandoff === true`，调用 `fail()` 退出竞争。内置边缘滑动要求手指实际按在边缘。若 `native`、`accepts` 或同步回调抛错，路由会清理所有候选管理器及待执行定时任务，再抛出原始异常。下一次按下可重新开始。取消和禁用时，当前管理器接收取消帧，其余候选管理器各重置一次。销毁路由时静默重置各候选管理器。

## 会话筛选与输入钩子

`enabled` 默认为 `true`。设为 `false` 时仍执行 `setup`，可用 `manager.enable(name)` 启用插件。更新配置时保留管理器的启用状态。每次会话开始时，管理器对已启用的插件依次检查 `enabled(frame, options)` 和 `apply(frame, options)`。两者都可省略，接收首帧和解析后的配置。任一函数返回 `false` 时跳过后续检查，插件退出本次竞争、取消待执行任务并重置状态。下一次会话重新判断。

插件须在 `setup` 中订阅依赖事件，或返回输入钩子或扩展。首帧调用 `onStart`，移动调用 `onMove`，最后一个触点正常抬起调用 `onEnd`，取消时调用 `onCancel`。阶段钩子执行后，若分派仍在继续且插件未被淘汰，再调用可选的 `onFrame`。追加触点和部分抬指只调用 `onFrame`。

## 插件清理

设置 `shouldPreserveOnRelease: true` 后，若识别器在正常抬指时尚未发出事件，管理器会取消本轮任务并保留匹配历史。已胜出的上一轮仍可完成延迟确认。例如，随后开始的拖动不会取消前一次点击的 `singleTap`。调用 `cancel()`、`reset()` 或 `destroy()` 会清除所有待确认任务。

获取资源后立即调用 `onDispose`。若 `setup` 抛错，管理器先释放当前插件已注册的资源，再逆序销毁先前安装的插件。清理出错时仍会执行后续回调，优先抛出原始安装或分派错误，否则抛出首个清理错误。`updateOptions()` 成功替换实例时会释放旧实例，安装失败时会释放新实例并保留原实例。

## 插件依赖与事件订阅

在 `definePlugin` 中用 `requires` 声明必需依赖，用 `optional` 声明可选依赖。将同一个插件对象排在使用方之前，TypeScript 会从对象推导 `getExtension(name)` 的返回值和 `subscribe(event, listener)` 的事件载荷。按名称引用自定义插件时，扩展类型来自 `GestureExtensionMap`，事件名来自 `GesturePluginMap` 或同名的已注册事件。

可选依赖缺席时，`getExtension(name)` 返回 `undefined`，`subscribe(event, listener)` 返回可重复调用的空操作函数。已注册的依赖都须排在使用方之前。直接传入 `plugins` 数组时，`createManager` 自动推导元组并检查必需依赖缺失、重复注册、依赖顺序以及事件名与回调名冲突。单独保存数组时可用 `as const` 保留顺序信息。管理器在运行时校验动态数组和插件对象引用。

管理器在执行任何 `setup` 前检查必需依赖缺失、重复、自引用、循环、顺序错误和同名对象不匹配。依赖按原顺序安装。仅在 `setup` 中订阅直接依赖的事件。事件通过竞争规则后，先通知应用监听器，再按订阅顺序同步通知符合条件的插件。禁用、会话筛选未通过或已被淘汰的插件会跳过通知。内部订阅计入 `isEventNeeded`，重置后保留。返回的取消函数可重复调用。安装失败、配置替换或销毁时自动移除对应实例的订阅。

## 插件注册顺序

显式注册插件时，通过 `options[name]` 传入覆盖项。`plugins`、`rules`、回调、时钟和追踪配置保留在顶层。注册 `pan` 后，可直接传入配置补丁，例如 `updateOptions({ pan: { threshold: 8 } })`。

编写封装函数时，可从 `@one-touch/manager` 导入 `CheckedPlugins<Plugins, Prefix>`。该类型将预先安装的 `Prefix` 放在传入的 `Plugins` 元组之前进行校验。必需依赖和已安装的可选依赖都须先于使用方注册。直接传入数组字面量，或用 `as const` 保留元组。TypeScript 会检查整个元组中的事件名与回调名冲突，包括预设内置插件。管理器在执行 `setup` 前校验动态数组和插件对象引用。

## 查询已安装的插件

管理器的三个查询方法返回独立的只读快照。查询不会重新执行 `setup` 或 `resolveOptions`，也不会中断当前手势。

- `getPlugins()` 按注册顺序列出 `name`、`events`、`protocol` 和 `meta`，包括已禁用的插件。`meta.version` 表示插件发布版本，`protocol` 对应 `PLUGIN_PROTOCOL`。`meta.description` 和 `meta.tags` 由插件作者提供。
- `getDependencyGraph()` 的 `nodes` 按注册顺序列出插件名。`edges` 从 `consumer` 指向 `provider`，每个插件先列出必需依赖，再列出可选依赖。未安装的可选依赖保留在边中，`required` 和 `installed` 均为 `false`。
- `getPluginOptions(name)` 只接受已注册的名称。返回值中，`defaults` 为插件默认值，`factory` 为工厂参数，`overrides` 为管理器显式配置，`resolved` 为传给 `setup` 的最终值。

```ts
import { createManager } from 'one-touch/manager'
import { createPan } from 'one-touch/recognizers'

const manager = createManager({
  plugins: [createPan({ axisThreshold: 8 })],
  options: { pan: { axisThreshold: 12 } },
})
const pan = manager.getPluginOptions('pan')
pan.factory?.axisThreshold // 8
pan.overrides?.axisThreshold // 12
pan.resolved.axisThreshold // 12
manager.getDependencyGraph().nodes // ['pan']
manager.destroy()
```

按名称和按对象声明依赖会生成相同的边。缺少必需依赖、重复声明、注册顺序错误或对象引用不匹配都会在执行任何 `setup` 之前抛错。JavaScript 查询未知名称时也会抛错。

`updateOptions` 成功安装新配置后，重新查询即可读取更新后的各层配置。安装失败时仍可查询上一次成功安装的配置。通过 `getPluginOptions('tap').overrides?.doubleTap` 读取显式设置的双击条件，通过 `resolved.doubleTap` 读取合并结果。预设的内置快捷配置计入工厂配置，显式覆盖项单独记录。

字段可能缺失，读取前请检查是否为 `undefined`。快照仅复制数组和对象自身可枚举的数据字段，保留循环引用。函数、访问器、类型化数组和 `DataView` 的快照值为 `undefined`，插件仍收到原始配置。

## 插件生命周期追踪

同时传入 `trace` 和 `lifecycleNow: () => performance.now()` 可开启插件计时。缺少任一选项时，管理器跳过计时。通过 `entry.kind === 'lifecycle'` 筛选记录，读取插件名 `plugin`、阶段 `phase`、执行结果 `outcome`、逻辑时间 `timeStamp` 和耗时 `durationMs`。

从 `one-touch/devtools` 或 `@one-touch/devtools` 导入 `createDebugger`。将 `inspector.trace` 传给管理器后，调用 `inspector.getPluginStats(manager.getPlugins())` 按注册顺序查看各插件、各阶段的调用次数 `count`、总耗时 `totalMs`、平均耗时 `meanMs`、第 95 百分位数 `p95Ms` 和最大耗时 `maxMs`。耗时单位为毫秒。 详见[计时范围与嵌套调用](../packages/devtools.md#插件生命周期追踪)。

## 插件调试记录

在 `trace(entry)` 中用 `entry.kind === 'debug'` 缩小 `GestureTrace` 的类型，读取插件名 `plugin`、测量名称 `label`、标量 `value` 和逻辑时间 `timeStamp`（毫秒）。调试记录按调用顺序同步发送，不触发手势事件或改变竞争结果。 独立包 `@one-touch/manager` 导出常量 `TRACE.debug`。
