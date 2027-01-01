---
outline: 2
pageClass: api-detail
---

# Platform testing {#overview}

## createDOMDriver() {#create-dom-driver}

Dispatch bubbling synthetic events using the same feature check as bindGesture.

- **Import** `@one-touch/test-utils/dom`

- **Type**

  ```ts
  function createDOMDriver<E extends object>(
    target: DOMTarget<E>,
    clock?: TestClock,
  ): SyncDriver
  ```

- **Parameters**

  - `target` — Bound element in a live document.
  - `clock` — Time source shared with the receiving manager.

- **Returns**

  Controls for the caller-owned binding.

- **Example**

  ```ts
  import { createDOMDriver } from '@one-touch/test-utils/dom'
  const driver = createDOMDriver(document.body)
  driver.tap({ x: 10, y: 20 }) // dispatch press and release
  driver.destroy()
  ```

- **See also**

  [TestClock](./test-utils.md#test-clock) · [Package guide](../packages/test-utils.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/test-utils/src/dom.ts)

## createMiniProgramDriver() {#create-mini-program-driver}

Forward synthetic snapshots through the supplied mini program handlers.

- **Import** `@one-touch/test-utils/miniprogram`

- **Type**

  ```ts
  function createMiniProgramDriver(
    handlers: TouchHandlers,
    clock?: TestClock,
  ): SyncDriver
  ```

- **Parameters**

  - `handlers` — Callbacks returned by createTouchHandlers.
  - `clock` — Share with the manager for timed recognition.

- **Returns**

  Controls for a caller-owned binding.

- **Example**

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

- **See also**

  [TestClock](./test-utils.md#test-clock) · [Package guide](../packages/test-utils.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/test-utils/src/miniprogram.ts)

## createMiniGameDriver() {#create-mini-game-driver}

Create an in-memory mini game host with listener-specific removal.

- **Import** `@one-touch/test-utils/miniprogram`

- **Type**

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

- **Parameters**

  - `clock` — Logical clock shared with the bound gesture.

- **Returns**

  Input controls and a target for bindMiniGame.

- **Example**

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

- **See also**

  [TestClock](./test-utils.md#test-clock) · [Package guide](../packages/test-utils.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/test-utils/src/miniprogram.ts)

## createPlaywrightDriver() {#create-playwright-driver}

Drive a main-document locator without replacing page timers. Await each operation and destroy the driver before closing the page.

- **Import** `@one-touch/test-utils/playwright`

- **Type**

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

- **Parameters**

  - `locator` — Playwright locator resolved on the first press of each gesture.
  - `settings` — Input delivery and coordinate origin.

- **Returns**

  A driver that owns its contacts and optional CDP session.

- **Example**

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

- **See also**

  [PlaywrightDriverOptions](./test-platforms.md#playwright-driver-options) · [TouchPoint](./core.md#touch-point) · [DriverPoint](./test-utils.md#driver-point) · [TapOptions](./test-utils.md#tap-options) · [Package guide](../packages/test-utils.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/test-utils/src/playwright.ts)

## PlaywrightDriverOptions {#playwright-driver-options}

Browser input settings fixed for the driver's lifetime.

- **Import** `@one-touch/test-utils/playwright`

- **Type**

  ```ts
  interface PlaywrightDriverOptions {
    mode?: 'synthetic' | 'cdp'
    coordinates?: 'element' | 'viewport'
  }
  ```

- **Members**

  - `mode` CDP requires Chromium with touch enabled.
  - `coordinates` Reference point for CSS pixels, fixed until the last contact leaves.

- **Example**

  ```ts
  import type { PlaywrightDriverOptions } from '@one-touch/test-utils/playwright'

  const input: PlaywrightDriverOptions = {
    mode: 'synthetic',
    coordinates: 'element',
  }
  ```

- **See also**

  [Package guide](../packages/test-utils.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/test-utils/src/playwright/types.ts)

## PlaywrightDriver {#playwright-driver}

Sequential asynchronous input operations and a snapshot of active contacts.

- **Import** `@one-touch/test-utils/playwright`

- **Type**

  ```ts
  type PlaywrightDriver = Awaited<ReturnType<typeof createPlaywrightDriver>>
  ```

- **Example**

  ```ts
  import type { PlaywrightDriver } from '@one-touch/test-utils/playwright'

  async function press(driver: PlaywrightDriver) {
    await driver.press({ x: 10, y: 20 })
    await driver.release()
  }
  ```

- **See also**

  [Package guide](../packages/test-utils.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/test-utils/src/playwright.ts)
