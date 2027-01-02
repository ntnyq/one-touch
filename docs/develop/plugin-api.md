# Plugin API

The root `createGesture(options)` and `createBasicGesture(options)` from `one-touch/recognizers` share the default preset. Existing thresholds, onXxx callbacks and session methods remain available. Select individual gestures with `createManager` from `one-touch/manager`.

Use the [third-party plugin template](plugin-template.md) to verify independent installation, protocol versions and published declarations.

## Register built-ins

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

The default preset registers `tap`, `longPress`, `pan`, `swipe`, `pinch`, `rotate`, `twoFingerPan`, `transform` and `multiTouch`. Set [gesture options](../guide/api.md) by plugin name. The tap plugin shares release history for `tap`, `singleTap` and `doubleTap`. With the default preset, use `createGesture({ doubleTap: { interval: 300 } })` to set the double-tap interval.

`createDefaultPlugins(options)` returns a readonly tuple. Use `createGesture({ plugins: [edge] })` to append plugins in array order after the preset. Omitting `plugins` or passing an empty array keeps the selected preset. Register [advanced gestures](../packages/recognizers.md) explicitly. Duplicate registrations and event collisions fail before setup. Pass the resulting manager to bindGesture or createTouchHandlers. Each subscription returns an idempotent unsubscribe function. Destroy the instance on unmount.

## Local plugin types

Use an event dictionary with `definePlugin` to keep types local to an installation. Each `event<T>()` declares the payload for one key. TypeScript checks `emit`, callback parameters, `subscribe` and `once` against that key. The marker performs no runtime validation.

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

The manager infers overrides from `defaults` and factory `options`. Fields with concrete defaults are available during resolution. A resolver’s return type flows to `enabled`, `apply` and `setup`. Return `extension` from `setup` to expose methods under the plugin name. Read the extension again after a settings change because the manager reinstalls the plugin.

For shared declarations or payloads parameterized by the native input type, keep the event name array and augment `GestureEventMap`, `GestureOptionsMap`, `GestureExtensionMap` and `GesturePluginMap` as needed. Both forms can share a manager. Local events leave the global `EventName` union unchanged.

## Module augmentation

Augment `one-touch/plugin` in the plugin's own TypeScript module. This example assumes a left edge at x = 0 and detects a single finger moving at least 60 coordinate units to the right. Each instance keeps its own count.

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

## Type boundaries

- `GestureEventMap<TRaw>` declares payloads. Optionally constrain the event names allowed for a plugin with `GesturePluginMap`. Each plugin may emit only the keys listed in its events array.
- Key `GestureOptionsMap` and `GestureExtensionMap` by plugin name. For a plugin named `edge` emitting `edgeDrag`, use `options: { edge: { width: 32 } }` and `onEdgeDrag`. The plugin reads its own settings through `setup({ options })`. Declaring an extension requires setup to return it.
- Declaration merging applies across a compilation. For each manager, the plugin tuple determines which events `subscribe()` accepts, which `onXxx` callbacks and plugin settings are available, and the shape of `extensions`. The example accepts both tap and edgeDrag. Removing edge makes onEdgeDrag, options.edge and extensions.edge invalid. Use `as const` for separately stored tuples. Dynamic arrays describe possible registrations.
- Annotate `onInput(frame: GestureFrame<MyEvent>)` to infer the native event and plugin tuple together. For explicit type arguments, declare `const plugins = [edge] as const` and call `createGesture<MyEvent, typeof plugins>({ plugins })`. Plugins process generic frames and must narrow platform fields before use.
- Observers declare `events: []`. See the [extension protocol](plugin-protocol.md) for lifecycle, conflict resolution and version checks.

## Event and callback name conflicts {#event-conflicts}

Pass `plugins: [first, second]` inline or use `as const` when storing the tuple. Managers, presets, framework bindings and `createPluginTester` use [`CheckedPlugins`](../api/registrations.md#checked-plugins) to check all registrations, including preset plugins. For example, `createGesture` installs `tap`, so an additional plugin cannot declare `doubleTap`.

| Declarations                                            | Conflicting key | Resolution                                                                                |
| ------------------------------------------------------- | --------------- | ----------------------------------------------------------------------------------------- |
| Two plugins declare `step` with identical payload types | `onStep`        | Keep one provider. Have the other plugin declare a dependency and subscribe to the event. |
| One or more plugins declare both `step` and `Step`      | `onStep`        | Choose a distinct event name such as `stepEnd`.                                           |
| An event is named `input` or `Input`                    | `onInput`       | Observe frames through the session's `onInput` or rename the custom event.                |

The type diagnostic lists conflicting callback keys under `eventError`. Each event reserves its key even if you omit the callback. For dynamic arrays, ambiguous unions and dependency object identity, the manager [validates the actual registrations](plugin-protocol.md#registration-and-dispatch) before the first `setup` call.

## Registration diagnostics {#registration-diagnostics}

Pass the complete ordered list to [`validatePlugins(plugins, rules?)`](../api/registrations.md#validate-plugins) before creating a manager. For a preset, include its built-ins. The function returns a read-only list of [`PluginDiagnostic`](../api/registrations.md#plugin-diagnostic) entries. An empty list means all declarations passed. Option resolution and setup still run at installation.

The following example registers the consumer before its provider. Moving `B` ahead of `A` fixes the order. Adding a dependency from `B` back to `A` would require changing a declaration.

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

Check `code` in application logic. Positions start at zero in the original arrays. For the example above, `pluginIndex` is 0 and `relatedIndex` is 1. A loop through three plugins returns `dependency-cycle` with `path` equal to `['A', 'B', 'C', 'A']`. Break the cycle before changing the order. An absent optional dependency is valid. A present optional provider must precede its consumer.

When a protocol, descriptor, event or callback check fails, correct those declarations and repeat validation. Once the registry is valid, the function checks dependencies and then rules. `createManager` keeps its existing first-error behavior and does no extra path analysis.

| Code                    | Cause                                                                |
| ----------------------- | -------------------------------------------------------------------- |
| `incompatible-protocol` | Unsupported protocol version.                                        |
| `invalid-plugin`        | Invalid name, event list, setup function, settings hook or filter.   |
| `duplicate-plugin`      | A plugin name occurs twice.                                          |
| `invalid-event`         | An event key is empty or has the wrong type.                         |
| `duplicate-event`       | An event name occurs twice.                                          |
| `callback-conflict`     | Different event names generate the same callback.                    |
| `reserved-callback`     | An event claims `onInput`.                                           |
| `invalid-dependencies`  | `requires` or `optional` is not an array.                            |
| `invalid-dependency`    | A dependency is malformed or refers to the consumer itself.          |
| `duplicate-dependency`  | A consumer declares the same provider twice, including across lists. |
| `missing-dependency`    | A required provider is absent.                                       |
| `dependency-mismatch`   | The registered object differs from the declared reference.           |
| `dependency-order`      | A provider follows its consumer.                                     |
| `dependency-cycle`      | Installed dependencies form a closed path.                           |
| `invalid-rule`          | Invalid rule mode or fewer than two members in the list.             |
| `unknown-recognizer`    | A rule names an unregistered plugin.                                 |
| `observer-in-rule`      | A member declares no events.                                         |
| `repeated-recognizer`   | A recognizer occurs twice in one group or across groups.             |

## Configuration precedence

For explicit registrations, pass overrides in `options[name]`. Keep `plugins`, `rules`, callbacks, clocks and tracing at the top level. Call `updateOptions({ pan: { threshold: 8 } })` with the settings map directly when `pan` is installed.

The default preset takes built-in settings such as `pan` at the top level. Only additional plugins belong in `options`, for example `{ plugins: [edge], pan: { threshold: 8 }, options: { edge: { width: 32 } } }`.

Plugins declaring `defaults` shallow-merge plain objects in increasing precedence order from `defaults` to factory `options`, manager settings and `updateOptions()` patches. Fields set to `undefined` are skipped. Explicit `0` and `false` are preserved. Nested values are replaced as a whole by default. The tap plugin uses `mergeOptions` to merge `tap.doubleTap.interval` and `tap.doubleTap.distance` independently. Without `defaults`, manager settings still replace the entire factory value at creation and subsequent patches shallow-merge plain objects.

`definePlugin` accepts the following configuration and metadata fields.

- `defaults` provides local defaults or fields from `GestureOptionsMap`. The options object and fields with concrete defaults are defined during resolution.
- The manager calls `resolveOptions(options)` synchronously once per installation before `setup`. Its return value determines the value and type of `context.options`. Omitting the resolver passes the merged settings through. If resolution throws during an update, the previous installation remains active.
- `meta` accepts a `PluginMeta` with optional `description`, `version` and readonly string array `tags`. The plugin version is independent of `PLUGIN_PROTOCOL`.

Names such as `trace`, `options`, `rules` and `onStep` can coexist with host fields. Set their values under `options`. Use `options.tap.doubleTap` for matching limits. A plugin named `doubleTap` can own `options.doubleTap` independently. Unknown keys fail before setup or replacement.

## Session filters and input hooks

`enabled` defaults to `true`. Setting it to `false` still runs `setup`. Call `manager.enable(name)` to activate the plugin. Option updates preserve the manager's enabled state. For each enabled plugin the manager checks the optional predicates `enabled(frame, options)` and then `apply(frame, options)` once per session with the first frame and resolved options. A false result skips further checks, withdraws the plugin from competition, cancels pending tasks and resets its state. The next session checks again.

Return an input hook or an extension from `setup`, or subscribe to a dependency. Use `onStart` for the first frame, `onMove` for movement, `onEnd` for the final normal release and `onCancel` for cancellation. The optional `onFrame` runs after the phase hook if dispatch continues and the plugin remains eligible. Additional contacts and partial releases invoke only `onFrame`.

## Plugin cleanup

Register cleanup functions synchronously during `setup`. Each reset runs the returned `reset()` hook followed by `onReset(fn)` callbacks in registration order. Teardown runs `destroy()` followed by `onDispose(fn)` callbacks once each in reverse registration order. Direct destruction skips reset, so register cleanup for both phases when needed.

With `shouldPreserveOnRelease: true`, releasing without an event cancels tasks from that round and keeps matching history. A previous winner can still confirm its result. For example, a subsequent drag leaves the previous `singleTap` pending. Calling `cancel()`, `reset()` or `destroy()` clears all pending confirmations.

Call `onDispose` as soon as you acquire a resource. If `setup` throws, the manager releases registered resources from that plugin before unwinding earlier plugins in reverse order. Cleanup continues after errors. The original installation or dispatch error takes precedence over the first cleanup error. A successful `updateOptions()` releases the old installation. Failed setup releases the replacement and keeps the original active.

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

The tester subscribes only to selected events. This affects `isEventNeeded`. With no listeners or rules, a lone long press skips its timer. A manual subscription, a dependent plugin's subscription or a competition rule can still start it. Event assertions read only `tester.events` and never add listeners. Check `tester.traces` for `kind === 'event'` to see dispatches even when no payload was recorded. [Timer example](../packages/test-utils.md#record-events)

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

## Plugin dependencies and subscriptions

Declare required providers in `requires` and optional providers in `optional` on `definePlugin`. Install the same plugin objects before the consumer so TypeScript can infer the result of `getExtension(name)` and the payload of `subscribe(event, listener)`. Custom string references use `GestureExtensionMap` for extensions and `GesturePluginMap` or a matching registered event name for events.

When an optional provider is absent, `getExtension(name)` returns `undefined` and `subscribe(event, listener)` returns an idempotent no-op. Every installed dependency must precede its consumer. For inline `plugins` arrays, `createManager` infers the tuple and checks dependency order, missing requirements, duplicate registrations and event or callback name conflicts. Use `as const` to preserve order in a separate variable. The manager checks dynamic arrays and object identity at runtime.

Import the `PluginDependency` type from `one-touch/plugin` to annotate a dependency.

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

Before any setup, the manager rejects missing requirements and duplicate, self, circular, out-of-order or mismatched references. Registration order stays fixed. Subscribe only during setup and only to direct providers. After arbitration, application listeners run first, then eligible plugins synchronously in subscription order. Disabled, filtered or eliminated consumers are skipped. Subscriptions count toward `isEventNeeded` and survive reset. The returned unsubscribe function is idempotent. Failed setup, replacement and destruction dispose the affected installation’s subscriptions.

`createTap()` exposes `manager.extensions.tap.hasPendingTap()` while a tap awaits double-tap matching. `createLongPress()` exposes `manager.extensions.longPress.isPending()` to check for a scheduled hold. Reading state alone starts no timers. Either an internal subscription or an application listener can request timed recognition.

Use `createMultiTap()` alone or register `[createLongPress(), createMultiTap()]` in that order. The multi-tap recognizer subscribes to `longPress`, so a recognized hold clears the tap count even without an application `onLongPress` listener.

## Plugin registration order

Default dispatch order is `tap`, `longPress`, `pan`, `swipe`, `pinch`, `rotate`, `twoFingerPan`, `transform`, `multiTouch`. Pass `only` to select a subset or `[]` to skip all built-ins. Additional `plugins` always follow in declaration order. Duplicate or unknown names, non-array values and settings for excluded recognizers throw. The `tap` recognizer emits `singleTap` and `doubleTap`. Select `tap` and use the top-level `doubleTap` option to configure pair matching.

`createGesture`, `createBasicGesture` and `createDefaultPlugins` check `options.plugins` after the selected built-ins. Use `createManager` for a fully explicit tuple. Required providers and any installed optional providers must precede their consumers. Pass an inline tuple or preserve it with `as const`. TypeScript checks event names and generated callbacks across the tuple, including any preset plugins. The manager checks dynamic arrays and object identity before setup.

Refer to preset providers by name. For example, `requires: ['pan']` enables `subscribe('panEnd', listener)`. Named dependencies on `tap` and `longPress` expose `hasPendingTap()` and `isPending()` through `getExtension`. A new factory call creates a different object.

Pass `{ plugins: [observer] }` as the second argument. Pass overrides for additional plugins in the second argument’s `options` map. The first argument configures the preset itself. Canvas and image preview install `transform` first, drag sort installs `longPressPan`, and carousel, drawer, board, split pane and image crop install `pan`. The returned manager includes the appended events and extensions.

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

## Plugin events and extensions in framework bindings

React, Vue, Angular, Solid and React Native bindings and directly invoked Svelte actions expose `gesture`. The plugin tuple determines event names and payloads for `gesture.subscribe(name, listener)` and `gesture.once(name, listener)`. Both return an unsubscribe function. Read current extensions by plugin name, for example `gesture.extensions.tap?.hasPendingTap()`.

Subscriptions can start before mount and survive manager replacement. `once` removes its listener before the first call. Unmount clears subscriptions. Extension entries are `undefined` before mount, while their plugin is absent and after unmount. Read them again after a successful rebuild. If plugin installation fails, the binding rethrows the original error. While the component stays mounted, the previous manager retains its contacts, callbacks, subscriptions and timer deadlines.

Use the earlier `counter` plugin inside a Vue component’s `setup`.

```ts
import { usePluginGesture } from 'one-touch/vue'

const { gesture, ref } = usePluginGesture({ plugins: [counter] })
const stop = gesture.subscribe('increment', ({ count }) => console.log(count))
gesture.once('increment', () => console.log(gesture.extensions.counter?.read()))
```

Call `gesture.disable(name)` or `gesture.enable(name)` for one plugin. Call `gesture.disable()` to cancel the current session and clear pending tasks. After `gesture.enable()`, input starts with a new press. Replacing the manager preserves each plugin’s enabled state. After mount, call `gesture.updateOptions(patch)` with registered option keys, for example `gesture.updateOptions({ pan: { threshold: 8 } })` with the preset. Changed settings cancel the gesture and reinstall plugins while retaining subscriptions. Patches affect only the current manager and are ignored before mount. Keep persistent changes in framework options.

## Inspect plugins in framework bindings {#binding-inspection}

React, Vue, Angular, Solid and React Native expose the queries on `binding.gesture`. For Svelte, call the action directly and use `action.gesture`. Preset bindings include the built-ins. Explicit bindings restrict queries to the supplied tuple.

Each call reads the current manager. Before mount and after unmount all three methods return `undefined`. While mounted, an unknown plugin name throws. A successful patch or replacement appears in the next snapshot. A failed replacement leaves the previous manager available. Reading a snapshot preserves earlier results and active contacts, and skips option resolution and setup.

In Vue, call `inspect()` after mount to pass the current inventory to [`getPluginStats()`](../packages/devtools.md#plugin-lifecycle-tracing).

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

## Inspect installed plugins

The three manager queries return independent read-only snapshots. They preserve the current gesture and never rerun `setup` or `resolveOptions`.

- `getPlugins()` lists `name`, `events`, `protocol` and `meta` in registration order, including disabled plugins. Authors can supply `meta.description`, `meta.tags` and the release version in `meta.version`. The separate `protocol` field matches `PLUGIN_PROTOCOL`.
- `getDependencyGraph()` lists registered names in `nodes`. Each entry in `edges` points from `consumer` to `provider`, with required dependencies first for each consumer. Missing optional providers remain in the graph with both `required` and `installed` set to `false`.
- `getPluginOptions(name)` accepts registered names only. It returns plugin `defaults`, the `factory` options, explicit manager `overrides` and the `resolved` value passed to `setup`.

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

Names and object references produce the same edges. Missing requirements, duplicate declarations, incorrect order and mismatched references throw before any `setup` runs. Querying an unknown name from JavaScript also throws.

Query again after a successful `updateOptions` installation to see the new layers. A failed installation leaves the previous settings visible. Inspect `getPluginOptions('tap').overrides?.doubleTap` for explicit limits and `resolved.doubleTap` for the combined values. Preset shortcuts supply factory settings. Explicit overrides appear separately.

Check individual fields for `undefined` before use. Snapshots copy arrays and own enumerable data fields, preserving cycles. Functions, accessors, typed arrays and `DataView` appear as `undefined`. Plugins still receive the original values.

## Plugin lifecycle tracing

Pass both `trace` and `lifecycleNow: () => performance.now()` to time plugins. The manager skips timing if either option is absent. Filter on `entry.kind === 'lifecycle'` to read the registration name `plugin`, operation `phase`, completion status `outcome`, logical `timeStamp` and elapsed `durationMs`.

Import `createDebugger` from `one-touch/devtools` or `@one-touch/devtools`. Pass `inspector.trace` to the manager and call `inspector.getPluginStats(manager.getPlugins())` to group calls by registration and phase in inventory order. Each row reports `count` and four durations in milliseconds, `totalMs`, `meanMs`, `p95Ms` and `maxMs`. See [timing boundaries and nested calls](../packages/devtools.md#plugin-lifecycle-tracing).

## Plugin diagnostics

Call `debug(label, value)` in an input hook or a scheduled callback. `PluginDebugValue` from `one-touch/plugin` or `@one-touch/plugin` accepts strings, numbers, booleans and `null`. The manager ignores nonfinite numbers and objects. It creates no debug records without a `trace` callback.

In `trace(entry)`, narrow `GestureTrace` with `entry.kind === 'debug'` to read `plugin`, `label`, the scalar `value` and logical `timeStamp` in milliseconds. Diagnostics arrive synchronously in call order without emitting gestures or changing arbitration.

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
