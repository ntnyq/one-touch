# @one-touch/test-utils

Install with `pnpm add -D @one-touch/test-utils`. The root, DOM and mini program entries require no test framework and use a logical clock. It has no entry under `one-touch`.

## Exports

| Entry                               | Functions                                               | Types                                                   |
| ----------------------------------- | ------------------------------------------------------- | ------------------------------------------------------- |
| `@one-touch/test-utils`             | `createGestureDriver`, `createTestClock`, `createInput` | `DragOptions`, `DriverPoint`, `TapOptions`, `TestClock` |
| `@one-touch/test-utils/dom`         | `createDOMDriver`                                       | —                                                       |
| `@one-touch/test-utils/miniprogram` | `createMiniProgramDriver`, `createMiniGameDriver`       | —                                                       |
| `@one-touch/test-utils/playwright`  | `createPlaywrightDriver`                                | `PlaywrightDriver`, `PlaywrightDriverOptions`           |

## Normalized input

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

`createGestureDriver(create)` exposes the original `gesture`, its `clock` and read-only `points` snapshots. Pass the clock into the manager so holds and delayed taps use logical time.

- `press(point?)` and `move(point)` accept one `DriverPoint` or an array per frame. Defaults are `id: 1`, `x: 0`, `y: 0` in pixels. Supply optional `pressure` per sample.
- `release(id?)` accepts one ID (default 1) or an array. Lifted points remain in `changedPoints`. Duplicate presses and unknown moves or releases throw before changing the batch.
- `tap(options?)` takes `TapOptions` with point fields and a 10 ms default duration. `drag({ from, to, id, duration, steps })` takes `DragOptions` with required endpoints, default ID 1, 200 ms and 10 linear moves.
- `cancel()` sends a cancellation for all active contacts. The direct driver's `reset()` silently resets the session without rewinding time. Its idempotent `destroy()` disposes the gesture and clears tasks. Further input throws.

`createTestClock()` returns a `TestClock` starting at zero. Use `getTime()`, `schedule(delay, run)` (returns a cancellation function), `getPendingCount()` and `clear()`. Both clock and driver accept finite nonnegative milliseconds in `advance(ms)`. Due tasks run before input, in registration order for ties, with a limit of 10,000 tasks per advance.

`createInput(type, options?)` copies normalized points without lifecycle checks. The defaults are `timeStamp: 0`, `points: []` and `changedPoints: points`. Supply lifted points explicitly on release. Optional `rawEvent` retains its identity.

## Platform bindings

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

`createDOMDriver(element, clock?)` dispatches bubbling synthetic events through the element. Like `bindGesture`, it selects pointer events when `onpointerdown` exists, otherwise touch events. Each changed pointer dispatches separately. Touch events use one snapshot per batch.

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

`createMiniProgramDriver(handlers, clock?)` forwards `touches`, `changedTouches` and `timeStamp` to component callbacks. For mini games, import `createMiniGameDriver(clock?)` from the same entry and call `bindMiniGame(driver.target, gesture)` from `one-touch/miniprogram`.

Platform drivers provide the same input controls. They create a clock if omitted. Share it with the manager for timed gestures. Both `reset()` and `destroy()` cancel active contacts. The caller owns binding cleanup, manager disposal and any remaining scheduled work.

## Playwright

The Playwright driver rejects `advance`, `tap` and `drag` durations above 2,147,483,647 ms with `RangeError` before changing contacts or sending input. Use a logical clock for longer delays.

Use an existing Playwright project. This example uses `@playwright/test` with `baseURL` set to the server hosting the H5 example. The driver accepts a main-document `Locator` structurally and adds no test runner dependency.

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

`await createPlaywrightDriver(locator, options?)` returns a `PlaywrightDriver`. The two `PlaywrightDriverOptions` fields are optional.

- `mode` defaults to `'synthetic'`. It dispatches events directly on the element in Chromium, Firefox and WebKit. For hit testing, pointer capture and native scrolling, use Chromium with `test.use({ hasTouch: true })` and pass `{ mode: 'cdp' }`. Creation fails on unsupported browsers. Only one CDP driver per page may hold contacts at a time.
- `coordinates` defaults to `'element'`. The first press scrolls the element into view and fixes its top left as the origin until all contacts leave. With `'viewport'`, scroll the page yourself and use main viewport coordinates. Both use CSS pixels.

Await `press`, `move`, `release`, `tap`, `drag`, `advance`, `cancel`, `reset` and `destroy` sequentially with the synchronous driver's arguments. Read active contacts from the read-only `points` snapshot. Synthetic timestamps follow logical time. Chromium timestamps CDP events. `advance(ms)` waits in real time while page timers run. Use the root entry for exact threshold tests.

If navigation or node replacement interrupts a gesture, the next dispatch rejects and clears contacts. Start again once the target is ready. `reset()` cancels contacts. `destroy()` also releases the CDP session and leaves the page open.
