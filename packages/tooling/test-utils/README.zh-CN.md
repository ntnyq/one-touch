<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/test-utils</h1>

<p align="center">在单元测试和浏览器测试中模拟触摸输入。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/test-utils"><img src="https://img.shields.io/npm/v/@one-touch/test-utils.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/test-utils"><img src="https://img.shields.io/npm/dy/@one-touch/test-utils.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/test-utils">API 参考</a>
</p>

## 安装

```sh
pnpm add -D @one-touch/test-utils one-touch
```

测试局部插件时，`createPluginTester(plugin)` 根据事件声明推导载荷类型。可按 `name` 缩小 `tester.events` 中的载荷类型范围，并通过 `tester.gesture.extensions` 访问实例方法。

## 用法

```ts
import assert from 'node:assert/strict'
import { createGestureDriver } from '@one-touch/test-utils'
import { createGesture } from 'one-touch'

let taps = 0
const driver = createGestureDriver(clock =>
  createGesture({ clock, onTap: () => taps++ }),
)
try {
  driver.tap({ x: 10, y: 20 })
  assert.equal(taps, 1)
} finally {
  driver.destroy()
}
```

## 导入路径

| 入口                                | 环境           |
| ----------------------------------- | -------------- |
| `@one-touch/test-utils`             | 单元测试       |
| `@one-touch/test-utils/dom`         | DOM            |
| `@one-touch/test-utils/miniprogram` | 小程序和小游戏 |
| `@one-touch/test-utils/playwright`  | Playwright     |

Playwright 驱动的 `advance`、`tap` 和 `drag` 时长超过 2,147,483,647 毫秒时，会在改变触点或发送输入前以 `RangeError` 拒绝操作。测试更长延迟时请使用逻辑时钟。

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

## 按需订阅事件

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

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
