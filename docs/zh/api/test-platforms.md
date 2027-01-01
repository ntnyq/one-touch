---
outline: 2
pageClass: api-detail
---

# 平台测试 {#overview}

## createDOMDriver() {#create-dom-driver}

为已绑定的浏览器元素派发冒泡事件。

- **导入** `@one-touch/test-utils/dom`

- **类型**

  ```ts
  function createDOMDriver<E extends object>(
    target: DOMTarget<E>,
    clock?: TestClock,
  ): SyncDriver
  ```

- **参数**

  - `target` 文档中已绑定的元素。
  - `clock` 与管理器共享的测试时钟。

- **详细信息**

  驱动器与 `bindGesture` 使用相同的输入源检测方式，绑定由调用方释放。

- **示例**

  ```ts
  import { createDOMDriver } from '@one-touch/test-utils/dom'
  const driver = createDOMDriver(document.body)
  driver.tap({ x: 10, y: 20 })
  driver.destroy()
  ```

- **相关链接**

  [TestClock](./test-utils.md#test-clock) · [包文档](../packages/test-utils.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/test-utils/src/dom.ts)

## createMiniProgramDriver() {#create-mini-program-driver}

将合成触点快照转发给小程序事件处理函数。

- **导入** `@one-touch/test-utils/miniprogram`

- **类型**

  ```ts
  function createMiniProgramDriver(
    handlers: TouchHandlers,
    clock?: TestClock,
  ): SyncDriver
  ```

- **参数**

  - `handlers` createTouchHandlers 返回的处理函数。
  - `clock` 与管理器共享的测试时钟。

- **详细信息**

  由调用方管理原会话和绑定的生命周期。

- **示例**

  ```ts
  import { createMiniProgramDriver } from '@one-touch/test-utils/miniprogram'
  import { createGesture } from 'one-touch'
  import { createTouchHandlers } from 'one-touch/miniprogram'
  const gesture = createGesture({ onTap: console.log })
  const driver = createMiniProgramDriver(createTouchHandlers(gesture))
  driver.tap()
  driver.destroy()
  gesture.destroy()
  ```

- **相关链接**

  [TestClock](./test-utils.md#test-clock) · [包文档](../packages/test-utils.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/test-utils/src/miniprogram.ts)

## createMiniGameDriver() {#create-mini-game-driver}

创建内存中的小游戏输入环境。

- **导入** `@one-touch/test-utils/miniprogram`

- **类型**

  ```ts
  function createMiniGameDriver(clock?: TestClock): SyncDriver & {
    target: {
      onTouchStart: (listener: TouchHandlers['onTouchStart']) => void
      offTouchStart: (listener: TouchHandlers['onTouchStart']) => void
      onTouchMove: (listener: TouchHandlers['onTouchStart']) => void
      offTouchMove: (listener: TouchHandlers['onTouchStart']) => void
      onTouchEnd: (listener: TouchHandlers['onTouchStart']) => void
      offTouchEnd: (listener: TouchHandlers['onTouchStart']) => void
      onTouchCancel: (listener: TouchHandlers['onTouchStart']) => void
      offTouchCancel: (listener: TouchHandlers['onTouchStart']) => void
    }
    destroy(): void
  }
  ```

- **参数**

  - `clock` 与绑定会话共享的逻辑时钟。

- **详细信息**

  将返回的目标传给 `bindMiniGame`，再用驱动器发送触点序列并验证监听器移除行为。

- **示例**

  ```ts
  import { createMiniGameDriver } from '@one-touch/test-utils/miniprogram'
  import { createGesture } from 'one-touch'
  import { bindMiniGame } from 'one-touch/miniprogram'
  const driver = createMiniGameDriver()
  const gesture = createGesture({ clock: driver.clock, onTap: console.log })
  const unbind = bindMiniGame(driver.target, gesture)
  driver.tap()
  unbind()
  driver.destroy()
  gesture.destroy()
  ```

- **相关链接**

  [TestClock](./test-utils.md#test-clock) · [包文档](../packages/test-utils.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/test-utils/src/miniprogram.ts)

## createPlaywrightDriver() {#create-playwright-driver}

为主文档中的定位器创建异步输入驱动器。

- **导入** `@one-touch/test-utils/playwright`

- **类型**

  ```ts
  function createPlaywrightDriver<TPage extends Page<TPage>>(
    locator: Locator<TPage>,
    settings?: PlaywrightDriverOptions,
  ): Promise<{
    readonly points: readonly TouchPoint[]
    press(point?: DriverPoint | readonly DriverPoint[]): Promise<void>
    move(point: DriverPoint | readonly DriverPoint[]): Promise<void>
    release: (id?: number | readonly number[]) => Promise<void>
    advance: (ms: number) => Promise<void>
    tap(options?: TapOptions): Promise<void>
    drag(options: DragOptions): Promise<void>
    cancel: () => Promise<void>
    reset: () => Promise<void>
    destroy: () => Promise<void>
  }>
  ```

- **参数**

  - `locator` 每轮首次按下时解析的定位器。
  - `settings` 输入模式和坐标原点。

- **详细信息**

  逐次等待操作完成，在关闭页面前销毁驱动器以释放触点和可选的 CDP 会话。

- **示例**

  ```ts
  import { createPlaywrightDriver } from '@one-touch/test-utils/playwright'
  import type { Page } from '@playwright/test'
  declare const page: Page
  const driver = await createPlaywrightDriver(page.locator('#surface'))
  try {
    await driver.press({ x: 40, y: 50 })
    await driver.release()
  } finally {
    await driver.destroy()
  }
  ```

- **相关链接**

  [PlaywrightDriverOptions](./test-platforms.md#playwright-driver-options) · [TouchPoint](./core.md#touch-point) · [DriverPoint](./test-utils.md#driver-point) · [TapOptions](./test-utils.md#tap-options) · [包文档](../packages/test-utils.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/test-utils/src/playwright.ts)

## PlaywrightDriverOptions {#playwright-driver-options}

配置浏览器输入模式和坐标系。

- **导入** `@one-touch/test-utils/playwright`

- **类型**

  ```ts
  interface PlaywrightDriverOptions {
    mode?: 'synthetic' | 'cdp'
    coordinates?: 'element' | 'viewport'
  }
  ```

- **详细信息**

  驱动器创建后沿用相同的模式和坐标解释方式。

- **成员**

  - `mode` 使用合成事件或 Chromium 调试协议。
  - `coordinates` 以元素或视口为坐标原点。

- **示例**

  ```ts
  import type { PlaywrightDriverOptions } from '@one-touch/test-utils/playwright'

  const input: PlaywrightDriverOptions = {
    mode: 'synthetic',
    coordinates: 'element',
  }
  ```

- **相关链接**

  [包文档](../packages/test-utils.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/test-utils/src/playwright/types.ts)

## PlaywrightDriver {#playwright-driver}

描述异步浏览器驱动器。

- **导入** `@one-touch/test-utils/playwright`

- **类型**

  ```ts
  type PlaywrightDriver = Awaited<ReturnType<typeof createPlaywrightDriver>>
  ```

- **详细信息**

  按顺序等待输入操作，检查当前活动触点后再开始下一次操作。

- **示例**

  ```ts
  import type { PlaywrightDriver } from '@one-touch/test-utils/playwright'

  async function press(driver: PlaywrightDriver) {
    await driver.press({ x: 10, y: 20 })
    await driver.release()
  }
  ```

- **相关链接**

  [包文档](../packages/test-utils.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/test-utils/src/playwright.ts)
