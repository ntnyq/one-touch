<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/test-utils</h1>

<p align="center">Simulate touch input in unit and browser tests.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/test-utils"><img src="https://img.shields.io/npm/v/@one-touch/test-utils.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/test-utils"><img src="https://img.shields.io/npm/dy/@one-touch/test-utils.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/test-utils">API Reference</a>
</p>

## Installation

```sh
pnpm add -D @one-touch/test-utils one-touch
```

For a local plugin, `createPluginTester(plugin)` infers each payload from its event declaration. Narrow `tester.events` entries by `name` and read instance methods from `tester.gesture.extensions`.

## Usage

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

## Entry Points

| Entry                               | Environment                  |
| ----------------------------------- | ---------------------------- |
| `@one-touch/test-utils`             | Unit tests                   |
| `@one-touch/test-utils/dom`         | DOM                          |
| `@one-touch/test-utils/miniprogram` | Mini programs and mini games |
| `@one-touch/test-utils/playwright`  | Playwright                   |

The Playwright driver rejects `advance`, `tap` and `drag` durations above 2,147,483,647 ms with `RangeError` before changing contacts or sending input. Use a logical clock for longer delays.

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

## Select events to record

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

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
