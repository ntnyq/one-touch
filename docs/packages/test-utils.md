# @one-touch/test-utils

Install with `pnpm add -D @one-touch/test-utils`. The root, DOM and mini program entries require no test framework and use a logical clock. It has no entry under `one-touch`.

## Exports

| Entry                               | Functions                                                                                                                                                                                                                                               | Types                                                                                                                                                                                                    |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@one-touch/test-utils`             | [`createGestureDriver`](../api/test-utils.md#create-gesture-driver), [`createPluginTester`](../api/test-utils.md#create-plugin-tester), [`createTestClock`](../api/test-utils.md#create-test-clock), [`createInput`](../api/test-utils.md#create-input) | [`DragOptions`](../api/test-utils.md#drag-options), [`DriverPoint`](../api/test-utils.md#driver-point), [`TapOptions`](../api/test-utils.md#tap-options), [`TestClock`](../api/test-utils.md#test-clock) |
| `@one-touch/test-utils/dom`         | [`createDOMDriver`](../api/test-platforms.md#create-dom-driver)                                                                                                                                                                                         | —                                                                                                                                                                                                        |
| `@one-touch/test-utils/miniprogram` | [`createMiniProgramDriver`](../api/test-platforms.md#create-mini-program-driver), [`createMiniGameDriver`](../api/test-platforms.md#create-mini-game-driver)                                                                                            | —                                                                                                                                                                                                        |
| `@one-touch/test-utils/playwright`  | [`createPlaywrightDriver`](../api/test-platforms.md#create-playwright-driver)                                                                                                                                                                           | [`PlaywrightDriver`](../api/test-platforms.md#playwright-driver), [`PlaywrightDriverOptions`](../api/test-platforms.md#playwright-driver-options)                                                        |

For a local plugin, `createPluginTester(plugin)` infers each payload from its event declaration. Narrow `tester.events` entries by `name` and read instance methods from `tester.gesture.extensions`.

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

## Test a plugin in isolation

Import `createPluginTester` from `@one-touch/test-utils`. Pass one plugin to create an isolated manager with a logical clock and subscribe to all declared events by default. Use `press` and `release` to send `start` and `end` frames, `move` to update coordinates and `advance(ms)` to advance time.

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

`events` records each `{ name, payload }` in delivery order. Narrow the payload by checking `name`. Inspect `traces` for inputs, events, diagnostics, failure reasons and cleanup. Calling `reset()` clears contacts and recognition state while keeping both histories. Access the manager through `gesture` and check pending tasks with `clock.getPendingCount()`.

## Select events to record {#record-events}

Use `createPluginTester({ plugins, options, rules, recordEvents })` to select events. Only `plugins` is required. Pass an array even for a single plugin. TypeScript infers the plugin settings, rule members and event names from that list. Omit `recordEvents` to record all declared events, pass `['longPress']` to record only long presses, or pass `[]` to disable automatic subscriptions. Duplicate names subscribe once. Unknown event names fail before setup.

All three forms read only own settings keyed by installed plugin names. The named form ignores inherited `options`, `rules` and `recordEvents`. Extra fields such as `onLongPress`, `onInput` and `mapPoint` on a settings variable are ignored. The driver supplies the logical clock and collects traces. For a plugin named `rules`, use `rules` in the shortcut settings or `options.rules` in the object form. Only the object form’s top-level `rules` sets composition rules. Use `tester.gesture.subscribe` to add a listener.

The tester subscribes only to selected events. This affects `isEventNeeded`. With no listeners or rules, a lone long press skips its timer. A manual subscription, a dependent plugin's subscription or a competition rule can still start it. Event assertions read only `tester.events` and never add listeners. Check `tester.traces` for `kind === 'event'` to see dispatches even when no payload was recorded.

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

## Test plugin settings and composition rules

In the object form, put plugin overrides in `options` and composition rules in `rules`. For the single-plugin and tuple shortcuts, the optional second argument accepts only settings keyed by plugin name, as in `createPluginTester(createPan(), { pan: { threshold: 8 } })`. TypeScript infers settings from the registered plugins and checks rule members against their names. Use registration names such as `pan`. Event names such as `panStart` cause a type error. For arrays widened to `PluginRegistration[]`, the manager checks names at runtime.

With `tap` installed, use `tap: { doubleTap: { interval: 30 } }` in `options` or the shortcut’s second argument to override the double-tap window in milliseconds. Rules support race, exclusive, sequence and simultaneous recognition. The tester supplies its own logical clock and trace collector.

## Assert events and extension state

Call these methods on the object returned by `createPluginTester`. Checks run synchronously and throw an `Error` on failure. Event assertions inspect the recorded history after arbitration without consuming entries. `reset()` resets the gesture and retains the history.

| Method                           | Check                                                                                                                         |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `assertEvents(names)`            | Match the complete sequence, including order and repetitions. Use `[]` to check that no events have been recorded.            |
| `assertEventCount(name, count)`  | Match the total for one event. Use `0` to check that the event was never recorded.                                            |
| `assertEvent(name, matches?)`    | Return the first matching payload. Omit the predicate to get the first payload for that name.                                 |
| `assertExtension(name, matches)` | Check and return the current extension by plugin name. After `updateOptions` reinstalls plugins, this reads the new instance. |

The move crosses the threshold of 8 before the 300 ms delay expires. Pan wins the race and suppresses the long press for this session.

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

## Test plugins with dependencies

Import `createPluginTester` from `@one-touch/test-utils`. Pass one plugin or an ordered tuple such as `createPluginTester([tap, counter])`. Only the supplied plugins are installed. They share one manager and one logical clock.

Register required providers first. Optional providers may be omitted but must also precede their consumers when present. Pass an inline array or preserve a tuple with `as const`. TypeScript checks dependencies, registration order and event or callback name conflicts. A single plugin must also satisfy its dependencies and leave `onInput` to the session. The manager validates dynamic arrays and object identity before any `setup` runs. Reuse the same plugin object for object dependencies.

`tester.events` contains selected events in delivery order. Narrow `payload` by checking `name`. The tuple determines the events accepted by `tester.gesture.subscribe` and `once` and the methods on `tester.gesture.extensions`. In this example the tester records `tap` before the derived `counted` event.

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

## Plugin diagnostics

With `createPluginTester(plugin)`, filter `tester.traces` for entries with `kind === 'debug'`. Only selected gesture events appear in `tester.events`.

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
