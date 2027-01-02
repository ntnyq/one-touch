<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/manager</h1>

<p align="center">注册识别器并协调手势竞争。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/manager"><img src="https://img.shields.io/npm/v/@one-touch/manager.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/manager"><img src="https://img.shields.io/npm/dy/@one-touch/manager.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/manager">API 参考</a>
</p>

## 安装

```sh
pnpm add @one-touch/manager @one-touch/recognizers
```

管理器根据 `plugins` 元组推导 `updateOptions` 的配置、回调与 `once`、`subscribe` 的载荷以及 `extensions` 的实例方法。可从 `@one-touch/manager` 导入 `PluginEvents`，用 `PluginEvents<typeof plugin>['increment']` 读取插件声明的 `increment` 载荷类型。

显式注册 `createTap()` 时，通过 `options.tap.doubleTap` 设置双击条件。内置预设保留顶层 `doubleTap`。两种入口均可调用 `updateOptions({ tap: { doubleTap: { distance: 16 } } })` 更新距离并保留原有间隔。

管理器设置 `pointerCancel: 'contact'` 后，局部取消会触发插件的 `onFrame` 和管理器的 `onInput`。`onCancel` 和会话清理只在整场取消时执行。

## 用法

调用 `observeNativeBehavior(listener)` 立即读取已启用插件的限制。任一插件声明 `true` 即保留对应操作。启停插件、暂停或恢复管理器、成功替换配置后会重新汇总。调用返回的函数停止订阅，销毁管理器时自动清理。

```ts
import { createManager, createRaceRule } from '@one-touch/manager'
import { createLongPress, createPan } from '@one-touch/recognizers'

export const manager = createManager({
  plugins: [createPan(), createLongPress()],
  rules: [createRaceRule('pan', 'longPress')],
  onPan: event => console.log(event.movement),
  onLongPress: frame => console.log(frame.center),
})
```

最先激活的识别器胜出。

调用 `manager.disable()` 会取消当前会话并清理待执行任务。禁用输入期间，插件无法调度新任务，包括重新安装时。调用 `manager.enable()` 后，先前通过 `manager.disable('pan')` 禁用的拖动识别器仍保持禁用。调用 `manager.enable('pan')` 可重新启用它。

使用 `createNestedGesture(candidates, { native })` 将拖动从子组件移交给父组件。`native` 返回 true 时由宿主接管滚动。卸载时调用 `manager.destroy()`。

[手势组合规则](https://one-touch.ntnyq.dev/zh/guide/composition)

声明 `defaults` 的插件按字段浅合并普通对象。优先级从低到高依次为 `defaults`、工厂 `options`、管理器同名配置、`updateOptions()` 补丁。值为 `undefined` 的字段会跳过，`0` 和 `false` 会保留，嵌套值默认整体替换。`tap` 插件通过 `mergeOptions` 分别合并 `tap.doubleTap.interval` 和 `tap.doubleTap.distance`。未声明 `defaults` 时，创建管理器时传入的同名配置仍整体替换工厂配置，后续补丁仍浅合并普通对象。

管理器使用宿主定时器时，调度超过 2,147,483,647 毫秒的任务会抛出 `RangeError`。注入的 `clock` 可支持更长的有限延迟。

## 会话筛选与输入钩子

`enabled` 默认为 `true`。设为 `false` 时仍执行 `setup`，可用 `manager.enable(name)` 启用插件。更新配置时保留管理器的启用状态。每次会话开始时，管理器对已启用的插件依次检查 `enabled(frame, options)` 和 `apply(frame, options)`。两者都可省略，接收首帧和解析后的配置。任一函数返回 `false` 时跳过后续检查，插件退出本次竞争、取消待执行任务并重置状态。下一次会话重新判断。

插件须在 `setup` 中订阅依赖事件，或返回输入钩子或扩展。首帧调用 `onStart`，移动调用 `onMove`，最后一个触点正常抬起调用 `onEnd`，取消时调用 `onCancel`。阶段钩子执行后，若分派仍在继续且插件未被淘汰，再调用可选的 `onFrame`。追加触点和部分抬指只调用 `onFrame`。

## 插件清理

获取资源后立即调用 `onDispose`。若 `setup` 抛错，管理器先释放当前插件已注册的资源，再逆序销毁先前安装的插件。清理出错时仍会执行后续回调，优先抛出原始安装或分派错误，否则抛出首个清理错误。`updateOptions()` 成功替换实例时会释放旧实例，安装失败时会释放新实例并保留原实例。

## 插件依赖与事件订阅

在 `definePlugin` 中用 `requires` 声明必需依赖，用 `optional` 声明可选依赖。将同一个插件对象排在使用方之前，TypeScript 会从对象推导 `getExtension(name)` 的返回值和 `subscribe(event, listener)` 的事件载荷。按名称引用自定义插件时，扩展类型来自 `GestureExtensionMap`，事件名来自 `GesturePluginMap` 或同名的已注册事件。

可选依赖缺席时，`getExtension(name)` 返回 `undefined`，`subscribe(event, listener)` 返回可重复调用的空操作函数。已注册的依赖都须排在使用方之前。直接传入 `plugins` 数组时，`createManager` 自动推导元组并检查必需依赖缺失、重复注册、依赖顺序以及事件名与回调名冲突。单独保存数组时可用 `as const` 保留顺序信息。管理器在运行时校验动态数组和插件对象引用。

从 `@one-touch/manager` 导入 `validatePlugins` 和 `PluginDiagnostic` 类型，可在安装前检查动态列表。`validatePlugins(plugins, rules?)` 通过时返回空数组。校验不执行 `resolveOptions` 和 `setup`，可通过[诊断码](https://one-touch.ntnyq.dev/zh/develop/plugin-api#registration-diagnostics)、从 0 开始的下标和依赖路径定位问题。

`PluginInspection<P, TAbsent>` 描述三个快照查询方法。`P` 为插件描述对象的联合类型。框架绑定使用 `undefined` 作为 `TAbsent`，表示当前没有挂载的管理器。

管理器在执行任何 `setup` 前检查必需依赖缺失、重复、自引用、循环、顺序错误和同名对象不匹配。依赖按原顺序安装。仅在 `setup` 中订阅直接依赖的事件。事件通过竞争规则后，先通知应用监听器，再按订阅顺序同步通知符合条件的插件。禁用、会话筛选未通过或已被淘汰的插件会跳过通知。内部订阅计入 `isEventNeeded`，重置后保留。返回的取消函数可重复调用。安装失败、配置替换或销毁时自动移除对应实例的订阅。

## 插件注册顺序

显式注册插件时，通过 `options[name]` 传入覆盖项。`plugins`、`rules`、回调、时钟和追踪配置保留在顶层。注册 `pan` 后，可直接传入配置补丁，例如 `updateOptions({ pan: { threshold: 8 } })`。

编写封装函数时，可从 `@one-touch/manager` 导入 `CheckedPlugins<Plugins, Prefix>`。该类型将预先安装的 `Prefix` 放在传入的 `Plugins` 元组之前进行校验。必需依赖和已安装的可选依赖都须先于使用方注册。直接传入数组字面量，或用 `as const` 保留元组。TypeScript 会检查整个元组中的事件名与回调名冲突，包括预设内置插件。管理器在执行 `setup` 前校验动态数组和插件对象引用。

## 查询已安装的插件

管理器的三个查询方法返回独立的只读快照。查询不会重新执行 `setup` 或 `resolveOptions`，也不会中断当前手势。

- `getPlugins()` 按注册顺序列出 `name`、`events`、`protocol` 和 `meta`，包括已禁用的插件。`meta.version` 表示插件发布版本，`protocol` 对应 `PLUGIN_PROTOCOL`。`meta.description` 和 `meta.tags` 由插件作者提供。
- `getDependencyGraph()` 的 `nodes` 按注册顺序列出插件名。`edges` 从 `consumer` 指向 `provider`，每个插件先列出必需依赖，再列出可选依赖。未安装的可选依赖保留在边中，`required` 和 `installed` 均为 `false`。
- `getPluginOptions(name)` 只接受已注册的名称。返回值中，`defaults` 为插件默认值，`factory` 为工厂参数，`overrides` 为管理器显式配置，`resolved` 为传给 `setup` 的最终值。

字段可能缺失，读取前请检查是否为 `undefined`。快照仅复制数组和对象自身可枚举的数据字段，保留循环引用。函数、访问器、类型化数组和 `DataView` 的快照值为 `undefined`，插件仍收到原始配置。

## 插件生命周期追踪

同时传入 `trace` 和 `lifecycleNow: () => performance.now()` 可开启插件计时。缺少任一选项时，管理器跳过计时。通过 `entry.kind === 'lifecycle'` 筛选记录，读取插件名 `plugin`、阶段 `phase`、执行结果 `outcome`、逻辑时间 `timeStamp` 和耗时 `durationMs`。

从 `one-touch/devtools` 或 `@one-touch/devtools` 导入 `createDebugger`。将 `inspector.trace` 传给管理器后，调用 `inspector.getPluginStats(manager.getPlugins())` 按注册顺序查看各插件、各阶段的调用次数 `count`、总耗时 `totalMs`、平均耗时 `meanMs`、第 95 百分位数 `p95Ms` 和最大耗时 `maxMs`。耗时单位为毫秒。

## 插件调试记录

在 `trace(entry)` 中用 `entry.kind === 'debug'` 缩小 `GestureTrace` 的类型，读取插件名 `plugin`、测量名称 `label`、标量 `value` 和逻辑时间 `timeStamp`（毫秒）。调试记录按调用顺序同步发送，不触发手势事件或改变竞争结果。 独立包 `@one-touch/manager` 导出常量 `TRACE.debug`。

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
