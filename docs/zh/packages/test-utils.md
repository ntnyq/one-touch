# @one-touch/test-utils

使用 `pnpm add -D @one-touch/test-utils` 单独安装。主入口、DOM 和小程序入口均无需测试框架，使用逻辑时钟。`one-touch` 不提供对应入口。

## 导出

| 入口                                | 函数                                                    | 类型                                                    |
| ----------------------------------- | ------------------------------------------------------- | ------------------------------------------------------- |
| `@one-touch/test-utils`             | `createGestureDriver`、`createTestClock`、`createInput` | `DragOptions`、`DriverPoint`、`TapOptions`、`TestClock` |
| `@one-touch/test-utils/dom`         | `createDOMDriver`                                       | —                                                       |
| `@one-touch/test-utils/miniprogram` | `createMiniProgramDriver`、`createMiniGameDriver`       | —                                                       |
| `@one-touch/test-utils/playwright`  | `createPlaywrightDriver`                                | `PlaywrightDriver`、`PlaywrightDriverOptions`           |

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
