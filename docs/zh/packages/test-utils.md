# @one-touch/test-utils

使用 `pnpm add -D @one-touch/test-utils` 单独安装。主入口、DOM 和小程序入口均无需测试框架，使用逻辑时钟。`one-touch` 不提供对应入口。

## 导出

| 入口                                | 函数                                                                                                                                                                                                                                                    | 类型                                                                                                                                                                                                     |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@one-touch/test-utils`             | [`createGestureDriver`](../api/test-utils.md#create-gesture-driver)、[`createPluginTester`](../api/test-utils.md#create-plugin-tester)、[`createTestClock`](../api/test-utils.md#create-test-clock)、[`createInput`](../api/test-utils.md#create-input) | [`DragOptions`](../api/test-utils.md#drag-options)、[`DriverPoint`](../api/test-utils.md#driver-point)、[`TapOptions`](../api/test-utils.md#tap-options)、[`TestClock`](../api/test-utils.md#test-clock) |
| `@one-touch/test-utils/dom`         | [`createDOMDriver`](../api/test-platforms.md#create-dom-driver)                                                                                                                                                                                         | —                                                                                                                                                                                                        |
| `@one-touch/test-utils/miniprogram` | [`createMiniProgramDriver`](../api/test-platforms.md#create-mini-program-driver)、[`createMiniGameDriver`](../api/test-platforms.md#create-mini-game-driver)                                                                                            | —                                                                                                                                                                                                        |
| `@one-touch/test-utils/playwright`  | [`createPlaywrightDriver`](../api/test-platforms.md#create-playwright-driver)                                                                                                                                                                           | [`PlaywrightDriver`](../api/test-platforms.md#playwright-driver)、[`PlaywrightDriverOptions`](../api/test-platforms.md#playwright-driver-options)                                                        |

测试局部插件时，`createPluginTester(plugin)` 根据事件声明推导载荷类型。可按 `name` 缩小 `tester.events` 中的载荷类型范围，并通过 `tester.gesture.extensions` 访问实例方法。

## 标准化输入

```ts
import { createGestureDriver } from '@one-touch/test-utils'
import { createGesture } from 'one-touch'

const driver = createGestureDriver(clock =>
  createGesture({ clock, longPress: { delay: 500 }, onLongPress: console.log }),
)
driver.press({ x: 10, y: 20 })
driver.advance(499)
driver.advance(1)
driver.release()
driver.destroy()
```

`createGestureDriver(create)` 提供原始实例 `gesture`、逻辑时钟 `clock` 和活动触点的只读快照 `points`。将时钟传给管理器后，长按和延迟确认的单击会按逻辑时间触发。

- `press(point?)` 和 `move(point)` 接受单个 `DriverPoint` 或同一帧的触点数组。默认值为 `id: 1`、`x: 0`、`y: 0`，坐标单位为像素。每次采样可指定压力 `pressure`。
- `release(id?)` 接受单个编号（默认 1）或编号数组。抬起的触点保留在 `changedPoints` 中。重复按下、移动或抬起未按下的触点会抛出异常，整批触点保持原状。
- `tap(options?)` 接受 `TapOptions`，包含触点字段和默认 10 毫秒的 `duration`。`drag({ from, to, id, duration, steps })` 接受 `DragOptions`，必须指定起止坐标，默认使用编号 1，在 200 毫秒内线性移动 10 步。
- `cancel()` 发送包含所有活动触点的取消输入。主入口驱动器的 `reset()` 静默重置会话并保留当前时间。`destroy()` 销毁手势实例并清空任务，可重复调用。销毁后继续输入会抛出异常。

`createTestClock()` 返回从 0 开始的 `TestClock`。使用 `getTime()` 读取时间，`schedule(delay, run)` 注册任务并返回取消函数，`getPendingCount()` 读取待执行任务数，`clear()` 清空任务。时钟和驱动器的 `advance(ms)` 接受有限非负毫秒数。到期任务先于同一时刻的输入执行，到期时间相同时按注册顺序执行。每次推进最多执行 10000 个任务。

`createInput(type, options?)` 复制标准化触点，跳过生命周期校验。默认使用 `timeStamp: 0`、`points: []` 和 `changedPoints: points`。抬起时需显式提供离开的触点。可选的 `rawEvent` 保留原始引用。

## 平台绑定

```ts
import { createTestClock } from '@one-touch/test-utils'
import { createDOMDriver } from '@one-touch/test-utils/dom'
import { createGesture } from 'one-touch'
import { bindGesture } from 'one-touch/dom'

const clock = createTestClock()
const gesture = createGesture({ clock, onPan: console.log })
const unbind = bindGesture(document.body, gesture)
const driver = createDOMDriver(document.body, clock)
driver.drag({ from: { x: 0, y: 0 }, to: { x: 100, y: 0 } })
driver.destroy()
unbind()
gesture.destroy()
```

`createDOMDriver(element, clock?)` 通过元素分派可冒泡的合成事件。选择规则与 `bindGesture` 一致。元素有 `onpointerdown` 属性时逐个分派指针事件，否则按批次分派触摸事件。

```ts
import { createTestClock } from '@one-touch/test-utils'
import { createMiniProgramDriver } from '@one-touch/test-utils/miniprogram'
import { createGesture } from 'one-touch'
import { createTouchHandlers } from 'one-touch/miniprogram'

const clock = createTestClock()
const gesture = createGesture({ clock, onTap: console.log })
const driver = createMiniProgramDriver(createTouchHandlers(gesture), clock)
driver.tap({ x: 10, y: 40 })
driver.destroy()
gesture.destroy()
```

`createMiniProgramDriver(handlers, clock?)` 向组件回调传递 `touches`、`changedTouches` 和 `timeStamp`。测试小游戏时，从同一入口导入 `createMiniGameDriver(clock?)`，再调用 `one-touch/miniprogram` 的 `bindMiniGame(driver.target, gesture)`。

平台驱动器提供相同的输入操作。省略时钟时会创建新时钟。测试定时手势时需与管理器共享时钟。`reset()` 和 `destroy()` 都会取消活动触点。调用方负责解绑、销毁管理器和清理其余定时任务。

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

测试器只订阅选中的事件，因此会影响 `isEventNeeded`。单独安装长按插件且没有监听器和组合规则时，插件跳过计时。手动订阅、依赖方的内部订阅或竞争规则仍可触发计时。事件断言只读取 `tester.events`，不会添加监听器。即使没有记录载荷，也可在 `tester.traces` 中筛选 `kind === 'event'` 查看分派情况。

```ts
import { createPluginTester } from '@one-touch/test-utils'
import { createLongPress } from 'one-touch/recognizers'

const hold = createLongPress({ delay: 300 })
const tester = createPluginTester({ plugins: [hold], recordEvents: [] })
try {
  tester.press()
  tester.clock.getPendingCount() // 0
  tester.cancel()
  tester.gesture.once('longPress', () => {})
  tester.press()
  tester.clock.getPendingCount() // 1
  tester.advance(300)
  tester.clock.getPendingCount() // 0
  tester.assertEvents([])
  const sent = tester.traces.some(
    entry => entry.kind === 'event' && entry.event === 'longPress',
  ) // true
} finally {
  tester.destroy()
}
```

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

## Playwright

Playwright 驱动的 `advance`、`tap` 和 `drag` 时长超过 2,147,483,647 毫秒时，会在改变触点或发送输入前以 `RangeError` 拒绝操作。测试更长延迟时请使用逻辑时钟。

在已有 Playwright 项目中使用。下面的示例使用 `@playwright/test`，将 `baseURL` 指向运行 H5 示例的服务器。`test-utils` 通过结构类型接收主文档中的 `Locator`，无需额外安装测试框架依赖。

```ts
import { createPlaywrightDriver } from '@one-touch/test-utils/playwright'
import { expect, test } from '@playwright/test'

test('drag', async ({ page }) => {
  await page.goto('/examples/h5/')
  const driver = await createPlaywrightDriver(page.locator('#surface'))
  try {
    await driver.drag({
      from: { x: 40, y: 90 },
      to: { x: 180, y: 90 },
      duration: 180,
      steps: 6,
    })
    await expect(page.locator('output')).toContainText('140.00')
  } finally {
    await driver.destroy()
  }
})
```

`await createPlaywrightDriver(locator, options?)` 返回 `PlaywrightDriver`。`PlaywrightDriverOptions` 提供两个选项。

- `mode` 默认为 `'synthetic'`，在 Chromium、Firefox 和 WebKit 中直接向元素分派合成事件，适合验证手势回调。验证命中测试、指针捕获和原生滚动时，在 Chromium 中设置 `test.use({ hasTouch: true })` 并传入 `{ mode: 'cdp' }`。不支持 CDP 时创建失败。同页只允许一个 CDP 驱动器持有活动触点。
- `coordinates` 默认为 `'element'`，首次按下时将元素滚动到可见区域，以此时的左上角为原点，直到所有触点离开。`'viewport'` 使用主视口坐标，调用方负责滚动。单位均为 CSS 像素。

逐次等待 `press`、`move`、`release`、`tap`、`drag`、`advance`、`cancel`、`reset` 和 `destroy`，参数与同步驱动器相同。通过只读 `points` 查看活动触点。合成事件使用逻辑时间戳，CDP 由浏览器计时。`advance(ms)` 等待实际时间，页面定时器继续运行。精确阈值用主入口测试。

节点替换或导航中断手势时，下一次分派会失败并清空触点。可在新目标就绪后重新按下。`reset()` 取消当前手势，`destroy()` 还会释放 CDP 会话，页面由调用方管理。

## 插件调试记录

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
