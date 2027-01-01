# Test a gesture

Install `@one-touch/test-utils` separately as a development dependency matching the SDK. For [the hold regression](../examples/gesture.test.ts) also install Vitest, copy the file to the app's test directory and run `pnpm exec vitest run tests/gesture.test.ts` with the actual destination path. The driver itself has no test runner requirement.

## Choose the input layer

- For recognition use `createGestureDriver(clock => createGesture({ clock, ...options }))`. Keep the supplied clock. Use `press({ id: 1, x: 10, y: 20 })`, `advance(ms)`, `move({ id: 1, x: 30, y: 20 })` and `release(1)`. Add a second ID before releasing the first to test partial lifts. The direct driver owns its manager. Destroy it in a finally block.
- For bindings share `createTestClock()` from the test package root with the manager. Use `createDOMDriver(element, clock)` from `@one-touch/test-utils/dom` after binding. Use `createMiniProgramDriver(handlers, clock)` or `createMiniGameDriver(clock)` from `@one-touch/test-utils/miniprogram`. Bind the game driver's `target`. Destroy platform drivers, unbind and dispose the manager separately.
- For Playwright import `createPlaywrightDriver` from `@one-touch/test-utils/playwright`. Use `const driver = await createPlaywrightDriver(page.locator('#surface'))`. Await each operation and `await driver.destroy()` in finally. Synthetic input targets the element directly. For native scrolling and pointer capture use Chromium with `hasTouch: true` and pass `{ mode: 'cdp' }` as the second driver argument. Use main-document locators and one active CDP driver per page. Coordinates default to CSS pixels relative to first press bounds. `advance(ms)` waits in real time.

Test just before and at a deadline. Due logical timers run before input at the same timestamp. Check `clock.getTime()` and `clock.getPendingCount()` after cancel. Assert event order and payloads, then repeat after remount.

## Record and replay

Import `createRecorder`, `replay`, `createDebugger` and `inspectRecording` from `one-touch/devtools`. Pass `onInput: recorder.onInput` from `const recorder = createRecorder()` at session creation. Call `recorder.start()` before the first press and `const recording = recorder.stop()` after the final lift. Save JSON before unmount. End captures before silent resets or configuration changes.

```ts
import { createGesture } from 'one-touch'
import { createDebugger, replay } from 'one-touch/devtools'

export async function inspectHold(json: string) {
  const inspector = createDebugger()
  const events: number[] = []
  await replay(json, clock =>
    createGesture({
      clock,
      trace: inspector.trace,
      longPress: { delay: 500 },
      onLongPress: frame => events.push(frame.duration),
    }),
  )
  return { events, state: inspector.getState() }
}
```

Recreate the original options, rules and listeners. Tracing alone does not subscribe to optional events. Input is already mapped. Replay with identity mapping and the supplied logical clock. Replay disposes the manager. Compare `inspectRecording(recording, options => createGesture(options))` across builds for changed timestamps, velocities and matrices. Keep device, viewport and pixel ratio alongside the capture.

In Playground, expand **Recognizers, composition and custom plugin**. Enable `travel`, choose an axis and distance, then compare `race` against `exclusive`, `sequence` or `simultaneous` for two distinct plugins in priority order. Travel fires once at the first qualifying single-finger move. Enable or disable each plugin independently. JSON stores the policy and settings. The generated Vitest file embeds the plugin and asserts payloads, order and times. To adapt the plugin locally edit `examples/vanilla/inspectPreset.ts` and rebuild. Imported JSON selects registered code only. Replay preserves `isHandoff`.

Use identical timestamps, IDs and final coordinates across adapters. Start with two contacts at x = 0 and 10, then lift both at 0 and 30 without a move. With no WXS bounds or origin correction, expect x = 10 and scale = 3 in the WXS commit, native UTS `transformEnd` and TypeScript `onTransformEnd`. Repeat with reversed contact order and separate lifts. Keep the remaining contact in `touches` and the lifted one in `changedTouches`.

Save the Playground export as `gesture.test.ts` in the test directory of a project with Vitest and one-touch. Run `pnpm exec vitest run tests/gesture.test.ts`. Check event names, times and payloads. The generated test allows floating-point rounding across engines. In the one-touch repository run `pnpm run test:contracts` to exercise all skill examples and verify bilingual export lists.

The Playwright driver rejects `advance`, `tap` and `drag` durations above 2,147,483,647 ms with `RangeError` before changing contacts or sending input. Use a logical clock for longer delays.

## Isolate one plugin

Use `createPluginTester(plugin)` from `@one-touch/test-utils`. Use `press` and `release` to send `start` and `end` frames, `move` to update coordinates and `advance(ms)` to advance time. Check `events` for ordered `{ name, payload }` pairs and `traces` for failure reasons. Reset between sessions and destroy the tester in a finally block.

## Select events to record

Use `createPluginTester({ plugins, options, rules, recordEvents })` to select events. Only `plugins` is required. Pass an array even for a single plugin. TypeScript infers the plugin settings, rule members and event names from that list. Omit `recordEvents` to record all declared events, pass `['longPress']` to record only long presses, or pass `[]` to disable automatic subscriptions. Duplicate names subscribe once. Unknown event names fail before setup.

All three forms read only own settings keyed by installed plugin names. The named form ignores inherited `options`, `rules` and `recordEvents`. Extra fields such as `onLongPress`, `onInput` and `mapPoint` on a settings variable are ignored. The driver supplies the logical clock and collects traces. For a plugin named `rules`, use `rules` in the shortcut settings or `options.rules` in the object form. Only the object form’s top-level `rules` sets composition rules. Use `tester.gesture.subscribe` to add a listener.

The tester subscribes only to selected events. This affects `isEventNeeded`. With no listeners or rules, a lone long press skips its timer. A manual subscription, a dependent plugin's subscription or a competition rule can still start it. Event assertions read only `tester.events` and never add listeners. Check `tester.traces` for `kind === 'event'` to see dispatches even when no payload was recorded.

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

## Plugin lifecycle timing

Pass `trace: inspector.trace` from `createDebugger()` in `one-touch/devtools` and `lifecycleNow: () => performance.now()` to the manager. Use `inspector.getPluginStats(manager.getPlugins())` for count, total, mean, P95 and maximum milliseconds per registration and phase. Filter the timeline by `kind === 'lifecycle'` and logical `timeStamp`. A parent's duration includes nested listeners. Clear the debugger between captures.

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
