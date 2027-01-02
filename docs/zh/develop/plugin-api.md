# 插件接口

根入口的 `createGesture(options)` 和 `one-touch/recognizers` 的 `createBasicGesture(options)` 使用相同的默认插件预设。原有阈值、onXxx 回调和会话方法继续可用。仅需部分手势时，使用 `one-touch/manager` 的 `createManager`。

使用[第三方插件模板](plugin-template.md)验证独立安装、协议版本与发布包声明。

## 注册内置插件

```ts
import { createManager } from 'one-touch/manager'
import { createPan, createTap } from 'one-touch/recognizers'

const gesture = createManager({
  plugins: [createTap(), createPan()],
  options: { pan: { threshold: 12 } },
  onPan(event) {
    console.log(event.velocity)
  },
})
const stop = gesture.subscribe('tap', frame => console.log(frame.center))
stop()
gesture.destroy()
```

[进阶手势](../packages/recognizers.md)按需注册。默认预设按顺序注册九个手势插件，依次为 `tap`、`longPress`、`pan`、`swipe`、`pinch`、`rotate`、`twoFingerPan`、`transform` 和 `multiTouch`。按插件名设置[手势配置](../guide/api.md)。`tap`、`singleTap` 和 `doubleTap` 由同一个插件识别，共享点击记录。使用默认预设时，通过 `createGesture({ doubleTap: { interval: 300 } })` 设置双击间隔。

`createDefaultPlugins(options)` 返回只读元组。使用 `createGesture({ plugins: [edge] })` 时，默认手势先注册，随后按数组顺序追加插件。省略 `plugins` 或传入空数组都会保留所选手势。重复注册内置插件或同名事件会在初始化前抛错。管理器可直接传给 bindGesture 或 createTouchHandlers。订阅返回幂等退订函数，组件卸载时调用 destroy。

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

## 模块声明合并

在插件自己的 TypeScript 模块中扩充 `one-touch/plugin`。下面的插件以 x = 0 为左边缘，识别向右移动至少 60 个坐标单位的单指手势。每个实例独立计数。

```ts
import { createGesture } from 'one-touch'
import type { GestureFrame } from 'one-touch/core'
import { definePlugin } from 'one-touch/plugin'

declare module 'one-touch/plugin' {
  interface GestureEventMap<TRaw = unknown> {
    edgeDrag: { dx: number; frame: GestureFrame<TRaw> }
  }
  interface GestureOptionsMap {
    edge: { width: number }
  }
  interface GestureExtensionMap {
    edge: { count: () => number }
  }
  interface GesturePluginMap {
    edge: 'edgeDrag'
  }
}

const edge = definePlugin({
  name: 'edge',
  events: ['edgeDrag'],
  meta: { description: 'Left edge drag', tags: ['navigation'] },
  defaults: { width: 24 },
  resolveOptions(options) {
    if (!Number.isFinite(options.width) || options.width < 0) {
      throw new RangeError('Invalid edge width')
    }
    return options
  },
  enabled: frame => !frame.isHandoff,
  apply(frame, options) {
    return (
      frame.points.length === 1
      && frame.center.x >= 0
      && frame.center.x <= options.width
    )
  },
  setup({ emit, onReset }) {
    let count = 0
    let startX: number | undefined
    onReset(() => {
      startX = undefined
    })

    return {
      extension: { count: () => count },
      onStart(frame) {
        startX = frame.center.x
      },
      onFrame(frame) {
        if (frame.points.length !== 1) startX = undefined
      },
      onMove(frame) {
        if (startX === undefined || frame.points.length !== 1) return
        const dx = frame.center.x - startX
        if (dx >= 60) {
          startX = undefined
          count++
          emit('edgeDrag', { dx, frame })
        }
      },
    }
  },
})

const gesture = createGesture({
  plugins: [edge],
  options: { edge: { width: 32 } },
  pan: { threshold: 12 },
  onTap(frame) {
    console.log(frame.center)
  },
  onEdgeDrag(event) {
    console.log(event.dx)
  },
})
gesture.subscribe('edgeDrag', event =>
  console.log(event.dx, gesture.extensions.edge.count()),
)
```

## 类型边界

- `GestureEventMap<TRaw>` 声明事件载荷，`GesturePluginMap` 可选地限定某个插件允许声明的事件名。emit 只能发送该插件 events 中的事件。
- `GestureOptionsMap` 和 `GestureExtensionMap` 以插件名为键。例如插件名为 `edge`，事件名为 `edgeDrag`，配置写作 `options: { edge: { width: 32 } }`，回调写作 `onEdgeDrag`。插件内部通过 `setup({ options })` 读取自身配置。声明实例能力后，setup 必须返回对应的 extension。
- 声明合并作用于整个编译项目。管理器根据插件元组推导 `subscribe()` 可订阅的事件、`onXxx` 回调、插件配置和 `extensions` 类型。上例可以订阅 tap 和 edgeDrag。移除 edge 后，onEdgeDrag、options.edge 和 extensions.edge 均会产生类型错误。单独保存插件数组时用 `as const` 保留元组，动态数组的类型只能描述可能出现的插件。
- 使用插件时，可通过 `onInput(frame: GestureFrame<MyEvent>)` 同时推导原始事件类型和插件元组。若显式指定泛型，先声明 `const plugins = [edge] as const`，再调用 `createGesture<MyEvent, typeof plugins>({ plugins })`。插件处理通用帧，平台字段需先做类型收窄。
- 只观察帧的插件声明 `events: []`。生命周期、冲突处理与版本校验见[扩展协议](plugin-protocol.md)。

## 事件名与回调名冲突 {#event-conflicts}

直接传入 `plugins: [first, second]`，或在单独声明数组时使用 `as const`。管理器、预设、框架绑定和 `createPluginTester` 通过 [`CheckedPlugins`](../api/registrations.md#checked-plugins) 检查完整的注册元组。预设内置插件也参与检查。例如，`createGesture` 已安装 `tap`，追加的插件不能再声明 `doubleTap`。

| 声明                                  | 冲突键    | 处理方式                                           |
| ------------------------------------- | --------- | -------------------------------------------------- |
| 两个插件都声明 `step`，载荷类型相同   | `onStep`  | 保留一个事件提供方，另一个插件声明依赖并订阅该事件 |
| 同一个或不同插件声明 `step` 和 `Step` | `onStep`  | 改用能生成不同回调名的事件名，如 `stepEnd`         |
| 事件名为 `input` 或 `Input`           | `onInput` | 用会话的 `onInput` 观察输入帧，或为自定义事件改名  |

类型错误中的 `eventError` 会列出冲突的回调键。校验只看声明，即使调用方省略回调，事件仍占用对应的键。对于动态数组、无法确定的联合类型和依赖对象的引用，管理器在执行首个 `setup` 前按[插件协议](plugin-protocol.md#注册与分派)校验实际注册项。

## 安装前的注册诊断 {#registration-diagnostics}

创建管理器前，按安装顺序将完整列表传给 [`validatePlugins(plugins, rules?)`](../api/registrations.md#validate-plugins)。使用预设时，把预设的内置插件也放入列表。函数返回只读的 [`PluginDiagnostic`](../api/registrations.md#plugin-diagnostic) 数组。空数组表示所有声明通过校验，配置解析和初始化仍在安装时执行。

下例中，使用方 `A` 排在提供方 `B` 之前。将 `B` 移到 `A` 之前即可修正顺序。如果 `B` 也依赖 `A`，则需要修改依赖声明。

```ts
import { validatePlugins } from 'one-touch/manager'
import { definePlugin } from 'one-touch/plugin'

function setup() {
  return { onFrame() {} }
}

const b = definePlugin({ name: 'B', events: [], setup })
const a = definePlugin({ name: 'A', events: [], requires: [b], setup })
const [issue] = validatePlugins([a, b])
issue?.code // 'dependency-order'
issue?.path // ['A', 'B']
validatePlugins([b, a]) // []
```

应用按 `code` 判断问题类型。位置从原数组的 0 开始计数，上例的 `pluginIndex` 为 0，`relatedIndex` 为 1。三个插件形成依赖环时，`dependency-cycle` 的 `path` 为 `['A', 'B', 'C', 'A']`。需要先解除循环依赖，再调整顺序。可选依赖允许缺席，已注册的可选提供方须排在使用方之前。

协议、描述对象、事件或回调校验失败时，先修正声明，再次校验。注册信息有效后，函数依次检查依赖和规则。`createManager` 沿用原有顺序抛出首个异常，不做额外的路径分析。

| 错误码                  | 原因                                                 |
| ----------------------- | ---------------------------------------------------- |
| `incompatible-protocol` | 插件协议版本不兼容。                                 |
| `invalid-plugin`        | 名称、事件列表、初始化函数、配置钩子或筛选条件无效。 |
| `duplicate-plugin`      | 插件名重复。                                         |
| `invalid-event`         | 事件名为空或类型错误。                               |
| `duplicate-event`       | 事件名重复。                                         |
| `callback-conflict`     | 不同事件名生成相同的回调名。                         |
| `reserved-callback`     | 事件占用保留回调 `onInput`。                         |
| `invalid-dependencies`  | `requires` 或 `optional` 的值不是数组。              |
| `invalid-dependency`    | 依赖声明无效，或插件依赖自身。                       |
| `duplicate-dependency`  | 同一插件在一个或两个依赖列表中重复声明提供方。       |
| `missing-dependency`    | 缺少必需的提供方。                                   |
| `dependency-mismatch`   | 注册对象与依赖声明中的对象引用不同。                 |
| `dependency-order`      | 提供方排在使用方之后。                               |
| `dependency-cycle`      | 注册列表中的依赖形成闭环。                           |
| `invalid-rule`          | 组合模式或成员列表无效，或成员少于两个。             |
| `unknown-recognizer`    | 规则引用未注册的插件。                               |
| `observer-in-rule`      | 规则成员未声明事件。                                 |
| `repeated-recognizer`   | 同一识别器在组内或跨组重复出现。                     |

## 配置优先级

显式注册插件时，通过 `options[name]` 传入覆盖项。`plugins`、`rules`、回调、时钟和追踪配置保留在顶层。注册 `pan` 后，可直接传入配置补丁，例如 `updateOptions({ pan: { threshold: 8 } })`。

默认预设通过顶层字段配置内置手势。`options` 只配置追加的插件，例如 `{ plugins: [edge], pan: { threshold: 8 }, options: { edge: { width: 32 } } }`。

声明 `defaults` 的插件按字段浅合并普通对象。优先级从低到高依次为 `defaults`、工厂 `options`、管理器同名配置、`updateOptions()` 补丁。值为 `undefined` 的字段会跳过，`0` 和 `false` 会保留，嵌套值默认整体替换。`tap` 插件通过 `mergeOptions` 分别合并 `tap.doubleTap.interval` 和 `tap.doubleTap.distance`。未声明 `defaults` 时，创建管理器时传入的同名配置仍整体替换工厂配置，后续补丁仍浅合并普通对象。

`definePlugin` 支持以下配置和元数据字段。

- `defaults` 声明局部配置或 `GestureOptionsMap` 中的默认字段。解析时配置对象和有明确默认值的字段均可直接读取。
- 管理器在每次安装时、调用 `setup` 前同步调用一次 `resolveOptions(options)`。返回值决定 `context.options` 的值和类型。省略解析函数时直接传入合并结果。更新时解析抛错，原实例继续使用旧配置。
- `meta` 的类型为 `PluginMeta`，可提供 `description`、`version` 和只读字符串数组 `tags`。插件版本独立于 `PLUGIN_PROTOCOL`。

插件名可以与 `trace`、`options`、`rules` 或 `onStep` 等宿主字段相同。通过 `options` 设置插件配置。通过 `options.tap.doubleTap` 配置双击条件。名为 `doubleTap` 的插件可独立使用 `options.doubleTap`。初始化或替换前会检查并拒绝未知配置键。

## 会话筛选与输入钩子

`enabled` 默认为 `true`。设为 `false` 时仍执行 `setup`，可用 `manager.enable(name)` 启用插件。更新配置时保留管理器的启用状态。每次会话开始时，管理器对已启用的插件依次检查 `enabled(frame, options)` 和 `apply(frame, options)`。两者都可省略，接收首帧和解析后的配置。任一函数返回 `false` 时跳过后续检查，插件退出本次竞争、取消待执行任务并重置状态。下一次会话重新判断。

插件须在 `setup` 中订阅依赖事件，或返回输入钩子或扩展。首帧调用 `onStart`，移动调用 `onMove`，最后一个触点正常抬起调用 `onEnd`，取消时调用 `onCancel`。阶段钩子执行后，若分派仍在继续且插件未被淘汰，再调用可选的 `onFrame`。追加触点和部分抬指只调用 `onFrame`。

## 插件清理

在 `setup` 中同步注册清理函数。每次重置先执行返回的 `reset()`，再按注册顺序执行 `onReset(fn)` 的回调。销毁时先执行 `destroy()`，再按注册逆序执行 `onDispose(fn)` 的回调，每个注册项只执行一次。直接销毁会跳过重置，因此需要在两个阶段都执行的操作应分别注册。

设置 `shouldPreserveOnRelease: true` 后，若识别器在正常抬指时尚未发出事件，管理器会取消本轮任务并保留匹配历史。已胜出的上一轮仍可完成延迟确认。例如，随后开始的拖动不会取消前一次点击的 `singleTap`。调用 `cancel()`、`reset()` 或 `destroy()` 会清除所有待确认任务。

获取资源后立即调用 `onDispose`。若 `setup` 抛错，管理器先释放当前插件已注册的资源，再逆序销毁先前安装的插件。清理出错时仍会执行后续回调，优先抛出原始安装或分派错误，否则抛出首个清理错误。`updateOptions()` 成功替换实例时会释放旧实例，安装失败时会释放新实例并保留原实例。

## 单独测试插件

从 `@one-touch/test-utils` 导入 `createPluginTester`。传入一个插件，测试工具会创建独立管理器，默认订阅插件声明的所有事件，并使用逻辑时钟。`press` 和 `release` 分别发送 `start` 和 `end` 输入帧。用 `move` 更新坐标，用 `advance(ms)` 推进时间。

```ts
import { createPluginTester } from '@one-touch/test-utils'
import { createLongPress } from 'one-touch/recognizers'

const tester = createPluginTester(createLongPress({ delay: 300 }))
try {
  tester.press({ x: 10, y: 20 })
  tester.advance(300)
  tester.release()
  console.log(tester.events[0]?.name) // longPress
} finally {
  tester.destroy()
}
```

`events` 按发送顺序记录 `{ name, payload }`，可通过 `name` 缩小载荷类型。`traces` 包含输入、事件、调试、失败原因和清理记录。`reset()` 清空触点并重置识别状态，保留两份记录。通过 `gesture` 访问管理器，通过 `clock.getPendingCount()` 检查待执行任务。

## 按需订阅事件 {#record-events}

使用 `createPluginTester({ plugins, options, rules, recordEvents })` 选择要记录的事件。只有 `plugins` 必填，单个插件也放入数组。TypeScript 根据该列表推导插件配置、规则成员和事件名。省略 `recordEvents` 时记录全部事件，传入 `['longPress']` 只记录长按，传入 `[]` 关闭自动订阅。重复名称只订阅一次，未知名称在初始化前报错。

三种调用形式都只读取配置对象自身持有的已注册插件配置。对象形式会忽略继承的 `options`、`rules` 和 `recordEvents`。混入变量的 `onLongPress`、`onInput`、`mapPoint` 等字段会被忽略。测试驱动提供逻辑时钟并收集追踪记录。名为 `rules` 的插件可通过快捷调用第二个参数中的 `rules` 或对象形式的 `options.rules` 配置。组合规则只通过对象形式的顶层 `rules` 设置。 需要监听事件时，调用 `tester.gesture.subscribe`。

测试器只订阅选中的事件，因此会影响 `isEventNeeded`。单独安装长按插件且没有监听器和组合规则时，插件跳过计时。手动订阅、依赖方的内部订阅或竞争规则仍可触发计时。事件断言只读取 `tester.events`，不会添加监听器。即使没有记录载荷，也可在 `tester.traces` 中筛选 `kind === 'event'` 查看分派情况。 [计时示例](../packages/test-utils.md#record-events)

## 测试插件配置和组合规则

对象式调用将插件配置放在 `options` 中，将组合规则放在同级的 `rules` 中。单插件和元组快捷调用的第二个参数只接受以插件名为键的插件配置，例如 `createPluginTester(createPan(), { pan: { threshold: 8 } })`。TypeScript 根据已注册插件推导配置类型，并检查组合规则中的插件名。规则引用注册名（如 `pan`），填写事件名（如 `panStart`）会触发类型错误。对于类型已拓宽为 `PluginRegistration[]` 的数组，管理器在运行时校验名称。

注册 `tap` 后，可在 `options` 或快捷调用的第二个参数中用 `tap: { doubleTap: { interval: 30 } }` 覆盖双击匹配窗口（毫秒）。`rules` 支持竞争、互斥、顺序和同时识别。测试工具使用自己的逻辑时钟和跟踪记录器。

## 断言事件和扩展状态

以下方法直接在 `createPluginTester` 的返回值上调用。断言同步执行，失败时抛出 `Error`。事件断言检查组合规则处理后记录的事件，保留完整历史。`reset()` 会重置手势状态并保留已记录的事件。

| 方法                             | 检查内容                                                                                     |
| -------------------------------- | -------------------------------------------------------------------------------------------- |
| `assertEvents(names)`            | 完整事件序列，包含顺序和重复次数。传入 `[]` 检查尚未记录事件。                               |
| `assertEventCount(name, count)`  | 指定事件的总次数。传入 `0` 检查该事件从未被记录。                                            |
| `assertEvent(name, matches?)`    | 返回首个满足条件的事件载荷。省略判断函数时返回该事件的首个载荷。                             |
| `assertExtension(name, matches)` | 按插件名读取并检查当前扩展，返回通过检查的实例。`updateOptions` 重新安装插件后会读取新实例。 |

下面的移动距离超过 8，平移先触发。竞争规则会阻止本次手势在 300 毫秒后触发长按。

```ts
import { createPluginTester } from '@one-touch/test-utils'
import { createRaceRule } from 'one-touch/manager'
import { createLongPress, createPan } from 'one-touch/recognizers'

const tester = createPluginTester({
  plugins: [createPan(), createLongPress()],
  options: {
    pan: { threshold: 8 },
    longPress: { delay: 300, tolerance: 20 },
  },
  rules: [createRaceRule('pan', 'longPress')],
})
try {
  tester.press({ x: 0 })
  tester.assertExtension('longPress', hold => hold.isPending())
  tester.move({ x: 12 })
  tester.assertExtension('longPress', hold => !hold.isPending())
  tester.advance(300)
  tester.release()
  tester.assertEvents(['panStart', 'pan', 'panEnd'])
  tester.assertEventCount('longPress', 0)
  tester.assertEvent('pan', frame => frame.movement.x === 12)
} finally {
  tester.destroy()
}
```

## 组合测试依赖插件

从 `@one-touch/test-utils` 导入 `createPluginTester`。传入单个插件或按注册顺序排列的元组，例如 `createPluginTester([tap, counter])`。所有插件共用一个管理器和逻辑时钟，测试工具只安装传入的插件。

先注册 `requires` 中的依赖。可以省略 `optional` 中的依赖，若注册也须放在使用方之前。直接传入数组字面量，或用 `as const` 保存元组。TypeScript 检查依赖、重复注册、安装顺序以及事件名与回调名冲突。单插件调用也会检查必需依赖和保留的回调名 `onInput`。管理器在执行任何 `setup` 前校验动态数组和对象引用。按对象声明依赖时，须传入同一个插件实例。

`tester.events` 按分派顺序记录选中的事件。根据 `name` 缩小 `payload` 的类型。`tester.gesture.subscribe`、`once` 和 `extensions` 只包含已注册插件的事件和扩展。下例先记录 `tap`，再记录 `counter` 发出的 `counted`。

```ts
import { createPluginTester } from '@one-touch/test-utils'
import { definePlugin, event } from 'one-touch/plugin'
import { createTap } from 'one-touch/recognizers'

const tap = createTap()
const counter = definePlugin({
  name: 'counter',
  requires: [tap],
  events: { counted: event<number>() },
  setup({ subscribe, emit }) {
    let count = 0
    subscribe('tap', () => emit('counted', ++count))
    return { extension: { read: () => count } }
  },
})

const tester = createPluginTester([tap, counter])
try {
  tester.tap()
  tester.assertEvents(['tap', 'counted'])
  const count = tester.assertEvent('counted')
  tester.assertExtension('counter', counter => counter.read() === count)
} finally {
  tester.destroy()
}
```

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

`createTap()` 提供 `manager.extensions.tap.hasPendingTap()`，用于查询轻触是否仍在等待双击判定。`createLongPress()` 提供 `manager.extensions.longPress.isPending()`，用于查询长按计时器是否仍在等待触发。仅查询状态不会启动计时器，插件内部订阅与应用监听器均可触发按需计时。

`createMultiTap()` 可单独使用。与 `createLongPress()` 组合时，按 `[createLongPress(), createMultiTap()]` 注册。连击识别器会订阅 `longPress`，即使应用未提供 `onLongPress`，识别到长按也会清空连击计数。

## 插件注册顺序

默认派发顺序为 `tap`、`longPress`、`pan`、`swipe`、`pinch`、`rotate`、`twoFingerPan`、`transform`、`multiTouch`。通过 `only` 选择其中一部分，传入 `[]` 跳过全部内置识别器。`plugins` 始终按声明顺序追加。重复名称、未知名称、非数组值和未选中识别器的阈值配置会抛错。`singleTap` 和 `doubleTap` 是 `tap` 的事件。要配置双击，请选择 `tap` 并传入顶层 `doubleTap`。

`createGesture`、`createBasicGesture` 和 `createDefaultPlugins` 将 `options.plugins` 排在选中的内置插件之后，按完整顺序校验。使用 `createManager` 可自行指定全部插件。必需依赖和已安装的可选依赖都须先于使用方注册。直接传入数组字面量，或用 `as const` 保留元组。TypeScript 会检查整个元组中的事件名与回调名冲突，包括预设内置插件。管理器在执行 `setup` 前校验动态数组和插件对象引用。

按名称引用预设内部创建的插件。例如，声明 `requires: ['pan']` 后可调用 `subscribe('panEnd', listener)`。按名称依赖 `tap` 和 `longPress` 时，可通过 `getExtension` 分别读取 `hasPendingTap()` 和 `isPending()`。再次调用工厂函数会生成不同的插件对象。

在第二个参数中传入 `{ plugins: [observer] }`。通过第二个参数的 `options` 配置追加的插件。第一个参数用于配置预设本身。画布和图片预览先注册 `transform`，拖动排序先注册 `longPressPan`，轮播、抽屉、看板、分栏和图片裁剪先注册 `pan`。返回的管理器可订阅追加插件的事件并读取其扩展。

```ts
import { createGesture } from 'one-touch'
import { definePlugin } from 'one-touch/plugin'
import { createCarouselPreset } from 'one-touch/presets'

const observer = definePlugin({
  name: 'observer',
  requires: ['pan'],
  optional: ['tap'],
  events: [],
  setup({ getExtension, subscribe }) {
    const tap = getExtension('tap')
    subscribe('panEnd', frame => {
      console.log(frame.movement.x, tap?.hasPendingTap())
    })
    return {}
  },
})

const gesture = createGesture({ plugins: [observer] })
const slides = createCarouselPreset(
  { count: 3, width: 320, render: console.log },
  { plugins: [observer] },
)
gesture.destroy()
slides.destroy()
```

## 框架绑定中的插件事件和扩展

React、Vue、Angular、Solid、React Native 的绑定和直接调用 Svelte action 的返回值都提供 `gesture`。`gesture.subscribe(name, listener)` 和 `gesture.once(name, listener)` 按插件元组推导事件名和载荷，两者均返回取消订阅函数。`gesture.extensions` 按插件名提供当前实例的扩展，例如 `gesture.extensions.tap?.hasPendingTap()`。

挂载前可以订阅。配置变更重建管理器时保留订阅，`once` 在首次调用前移除监听器。卸载时清除订阅。挂载前、插件缺席或卸载后，对应扩展为 `undefined`。重建成功后请重新读取扩展。若新插件安装失败，绑定会抛出原始异常。组件仍挂载时，原实例的触点、回调、订阅和定时器保持有效。

在 Vue 组件的 `setup` 中使用上文的 `counter` 插件。

```ts
import { usePluginGesture } from 'one-touch/vue'

const { gesture, ref } = usePluginGesture({ plugins: [counter] })
const stop = gesture.subscribe('increment', ({ count }) => console.log(count))
gesture.once('increment', () => console.log(gesture.extensions.counter?.read()))
```

调用 `gesture.disable(name)` 或 `gesture.enable(name)` 控制单个插件。`gesture.disable()` 会取消当前会话并清理待执行任务。`gesture.enable()` 从下一次按下开始接收输入。管理器重建后保留各插件的启用状态。挂载后调用 `gesture.updateOptions(patch)` 按插件名更新配置，例如预设支持 `gesture.updateOptions({ pan: { threshold: 8 } })`。配置变化会取消当前手势并重新安装插件，保留订阅。补丁仅作用于当前管理器，未挂载时忽略。需要跨重建保留的配置请写入框架选项。

## 框架绑定中的插件查询 {#binding-inspection}

React、Vue、Angular、Solid 和 React Native 通过 `binding.gesture` 查询。Svelte 直接调用 action 后使用 `action.gesture`。预设绑定包含内置插件，显式绑定只允许查询传入元组中的插件。

三个方法每次都读取当前管理器，挂载前和卸载后返回 `undefined`，挂载期间查询未知插件名会抛出异常。配置补丁或重建成功后，下次查询反映新配置。重建失败后仍可查询原管理器。查询保留之前取得的快照和当前手势，不执行配置解析或初始化。

在 Vue 中，挂载后调用 `inspect()`，把当前插件清单传给 [`getPluginStats()`](../packages/devtools.md#插件生命周期追踪)。

```ts
import { createDebugger } from 'one-touch/devtools'
import { useGesture } from 'one-touch/vue'

const inspector = createDebugger()
const { gesture, ref } = useGesture({ trace: inspector.trace })

function inspect() {
  const plugins = gesture.getPlugins()
  if (!plugins) return
  return {
    graph: gesture.getDependencyGraph(),
    pan: gesture.getPluginOptions('pan')?.resolved,
    stats: inspector.getPluginStats(plugins),
  }
}
```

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

在插件的输入钩子或 `schedule` 回调中调用 `debug(label, value)`。从 `one-touch/plugin` 或 `@one-touch/plugin` 导出的 `PluginDebugValue` 支持字符串、数字、布尔值和 `null`。管理器忽略非有限数字和对象。未配置 `trace` 时不生成调试记录。

在 `trace(entry)` 中用 `entry.kind === 'debug'` 缩小 `GestureTrace` 的类型，读取插件名 `plugin`、测量名称 `label`、标量 `value` 和逻辑时间 `timeStamp`（毫秒）。调试记录按调用顺序同步发送，不触发手势事件或改变竞争结果。

使用 `createPluginTester(plugin)` 时，在 `tester.traces` 中筛选 `kind === 'debug'` 的记录。`tester.events` 只包含选中的手势事件。

```ts
import { createPluginTester } from '@one-touch/test-utils'
import { definePlugin } from 'one-touch/plugin'

const position = definePlugin({
  name: 'position',
  events: [],
  setup({ debug }) {
    return {
      onMove: frame => debug('x', frame.center.x),
    }
  },
})

const tester = createPluginTester(position)
tester.press({ x: 0 })
tester.move({ x: 12 })
const sample = tester.traces.find(entry => entry.kind === 'debug')
console.log(sample?.value) // 12
tester.destroy()
```
