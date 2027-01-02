# Custom recognizers

Return `blockNative` from `setup` to reserve native actions for a plugin. For example, `blockNative: { panX: true }` reserves horizontal movement. Derive the flags from resolved options. Omitted flags add no restrictions.

## Publish a standalone plugin

Run `pnpm create @one-touch my-plugin --template plugin`, then install dependencies and build the generated project before running Vitest. Pin tested manager and plugin peers, declare supported protocol numbers separately and use `events: []` for extension-only providers. Reuse `tests/protocol.test.ts` and run the type checks against the installed tarball under NodeNext and Bundler. In the OneTouch checkout run `pnpm run test:packages -t "external plugin"` to verify the template and the independent consumer.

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
manager.getPluginOptions('counter').resolved.initial // 5
manager.destroy()
```

Use `manager.getPlugins()` to check registration order and event ownership. Inspect `manager.getDependencyGraph().edges` for missing optional providers with `installed === false`. Compare `defaults`, `factory`, `overrides` and `resolved` in `manager.getPluginOptions(name)` to explain the last successful installation without interrupting input. Check snapshot fields for `undefined` before use. Accessors, functions, typed arrays and `DataView` are excluded from the copied values.

The manager infers overrides from `defaults` and factory `options`. Fields with concrete defaults are available during resolution. A resolver’s return type flows to `enabled`, `apply` and `setup`. Return `extension` from `setup` to expose methods under the plugin name. Read the extension again after a settings change because the manager reinstalls the plugin.

For shared declarations or payloads parameterized by the native input type, keep the event name array and augment `GestureEventMap`, `GestureOptionsMap`, `GestureExtensionMap` and `GesturePluginMap` as needed. Both forms can share a manager. Local events leave the global `EventName` union unchanged.

## Shared declarations

`definePlugin` accepts the following configuration and metadata fields.

- `defaults` provides local defaults or fields from `GestureOptionsMap`. The options object and fields with concrete defaults are defined during resolution.
- The manager calls `resolveOptions(options)` synchronously once per installation before `setup`. Its return value determines the value and type of `context.options`. Omitting the resolver passes the merged settings through. If resolution throws during an update, the previous installation remains active.
- `meta` accepts a `PluginMeta` with optional `description`, `version` and readonly string array `tags`. The plugin version is independent of `PLUGIN_PROTOCOL`.

Plugins declaring `defaults` shallow-merge plain objects in increasing precedence order from `defaults` to factory `options`, manager settings and `updateOptions()` patches. Fields set to `undefined` are skipped. Explicit `0` and `false` are preserved. Nested values are replaced as a whole by default. The tap plugin uses `mergeOptions` to merge `tap.doubleTap.interval` and `tap.doubleTap.distance` independently. Without `defaults`, manager settings still replace the entire factory value at creation and subsequent patches shallow-merge plain objects.

## Recognize a drag from the left edge

This TypeScript example uses only `one-touch`. For synthetic starts (`isHandoff === true`), clear the origin and call `fail()` so lower-priority gestures can proceed. Start one contact within 24 units of the left edge. Emit `edgeDrag` once when the finger moves at least 60 units to the right. The input below logs `60` once, even though the second move travels farther.

```ts
import type { GestureFrame } from 'one-touch'
import { createManager } from 'one-touch/manager'
import { definePlugin } from 'one-touch/plugin'

declare module 'one-touch/plugin' {
  interface GestureEventMap<TRaw = unknown> {
    edgeDrag: { dx: number; frame: GestureFrame<TRaw> }
  }
}

const edge = definePlugin({
  name: 'edgeDrag',
  events: ['edgeDrag'],
  setup({ emit, fail }) {
    let start: number | undefined

    return {
      onFrame(frame) {
        if (frame.isFirst) {
          if (frame.isHandoff === true) {
            start = undefined
            fail()
            return
          }
          start = frame.center.x
        }

        if (start === undefined) {
          return
        }

        if (
          start < 0
          || start > 24
          || frame.points.length !== 1
          || frame.isLast
        ) {
          start = undefined
          fail()

          return
        }

        const dx = frame.center.x - start

        if (frame.type === 'move' && dx >= 60) {
          start = undefined
          emit('edgeDrag', {
            dx,
            frame,
          })
        }
      },
      reset() {
        start = undefined
      },
    }
  },
})

const gesture = createManager({ plugins: [edge] })
const unsubscribe = gesture.subscribe('edgeDrag', ({ dx }) => console.log(dx))

try {
  const positions = [12, 72, 90]
  for (const [index, x] of positions.entries()) {
    const points = [{ id: 1, x, y: 20 }]
    gesture.feed({
      type: index === 0 ? 'start' : 'move',
      timeStamp: index * 16,
      points,
      changedPoints: points,
    })
  }
  gesture.feed({
    type: 'end',
    timeStamp: 48,
    points: [],
    changedPoints: [{ id: 1, x: 90, y: 20 }],
  })
} finally {
  unsubscribe()
  gesture.destroy()
}
```

Clearing `start` before emitting prevents duplicate events. Change the positions to `[40, 100, 120]` to verify that starting outside the edge produces no event.

## Give the edge gesture priority over pan

Use [createEdgeManager](../examples/customRecognizer.ts) when a rightward edge drag should take priority over ordinary pan. Its two callbacks handle navigation and cumulative horizontal displacement. Attach the returned manager with `bindGesture` or `createTouchHandlers` and destroy it on teardown. The example assumes the left edge is x = 0. Map client coordinates first for an inset surface.

## Implementation notes

1. For a local recognizer use an event dictionary as shown above. For shared declarations import `definePlugin` and augment `GestureEventMap<TRaw = unknown>` in the same public plugin module. Use `one-touch/plugin` with the aggregate package or `@one-touch/plugin` throughout a standalone integration. Use unique event names. For options, instance methods or a different plugin name also declare the matching `GestureOptionsMap`, `GestureExtensionMap` or `GesturePluginMap` entries.
2. Keep mutable state inside `setup` so separate managers never share contacts. Initialize per-session state on `frame.isFirst`. Use `getShared(initializer)` for deliberately shared measurements. Match the manager's plugin protocol (currently `PLUGIN_PROTOCOL = 1`).
3. Call `fail(reason)` as soon as a candidate becomes impossible to release buffered competitors. Use `emit` for recognized payloads. Check `isEventNeeded(name)` before optional timer work. Use context `schedule` so cancellation and competition can stop pending tasks.
4. Register session cleanup with `onReset(fn)` during setup. Register `onDispose(fn)` immediately after acquiring each resource so failed setup also releases it. Returned hooks run first, then reset callbacks in order or disposal callbacks in reverse order. Reacquire instance extensions after settings changes. For listener-only plugins use `definePlugin` with an empty event list.

With the combined manager, the same start at x = 40 should yield ordinary pan. Cancel midway and repeat with a second manager to check isolation.

## Session selection

Use `enabled: false` for an initially disabled installation. Call `manager.enable(name)` to enable it. For dynamic selection, `enabled(frame, options)` and then `apply(frame, options)` inspect only the first frame and resolved settings. Rejection cancels pending work and resets recognition. For frame input return at least one of `onStart`, `onMove`, `onEnd`, `onCancel` or `onFrame`. Phase hooks precede `onFrame`. Keep `onFrame` for added contacts and partial lifts. Check cancellation separately from normal release in tests.

## Plugin dependencies and subscriptions

Declare required providers in `requires` and optional providers in `optional` on `definePlugin`. Install the same plugin objects before the consumer so TypeScript can infer the result of `getExtension(name)` and the payload of `subscribe(event, listener)`. Custom string references use `GestureExtensionMap` for extensions and `GesturePluginMap` or a matching registered event name for events.

When an optional provider is absent, `getExtension(name)` returns `undefined` and `subscribe(event, listener)` returns an idempotent no-op. Every installed dependency must precede its consumer. For inline `plugins` arrays, `createManager` infers the tuple and checks dependency order, missing requirements, duplicate registrations and event or callback name conflicts. Use `as const` to preserve order in a separate variable. The manager checks dynamic arrays and object identity at runtime.

Before installing a dynamic list, import `validatePlugins` and the `PluginDiagnostic` type from `one-touch/manager`. Pass the full list in installation order, including any preset plugins, and the same rules to `validatePlugins(plugins, rules)`. An empty array means the declarations passed. Resolve name and event conflicts first, then check again for dependencies and rules. For `dependency-order` move `relatedPlugin` ahead of `plugin`. For `dependency-cycle` follow `path` and remove a dependency that closes the loop. Validation skips `resolveOptions` and `setup`.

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

## Plugin registration order

Default dispatch order is `tap`, `longPress`, `pan`, `swipe`, `pinch`, `rotate`, `twoFingerPan`, `transform`, `multiTouch`. Pass `only` to select a subset or `[]` to skip all built-ins. Additional `plugins` always follow in declaration order. Duplicate or unknown names, non-array values and settings for excluded recognizers throw. The `tap` recognizer emits `singleTap` and `doubleTap`. Select `tap` and use the top-level `doubleTap` option to configure pair matching.

`createGesture`, `createBasicGesture` and `createDefaultPlugins` check `options.plugins` after the selected built-ins. Use `createManager` for a fully explicit tuple. Required providers and any installed optional providers must precede their consumers. Pass an inline tuple or preserve it with `as const`. TypeScript checks event names and generated callbacks across the tuple, including any preset plugins. The manager checks dynamic arrays and object identity before setup.

Refer to preset providers by name. For example, `requires: ['pan']` enables `subscribe('panEnd', listener)`. Named dependencies on `tap` and `longPress` expose `hasPendingTap()` and `isPending()` through `getExtension`. A new factory call creates a different object.

Pass `{ plugins: [observer] }` as the second argument. Pass overrides for additional plugins in the second argument’s `options` map. The first argument configures the preset itself. Canvas and image preview install `transform` first, drag sort installs `longPressPan`, and carousel, drawer, board, split pane and image crop install `pan`. The returned manager includes the appended events and extensions.

## Plugin events and extensions in framework bindings

Call `gesture.getPlugins()`, `gesture.getDependencyGraph()` and `gesture.getPluginOptions(name)` on the current binding (Svelte uses `action.gesture`). Each returns `undefined` before mount and after disposal. Read again after a patch or rebuild. Failed replacements retain the previous manager. With `trace: inspector.trace`, pass the mounted inventory to `inspector.getPluginStats(plugins)`.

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

## Plugin diagnostics

Call `debug(label, value)` in an input hook or a scheduled callback. `PluginDebugValue` from `one-touch/plugin` or `@one-touch/plugin` accepts strings, numbers, booleans and `null`. The manager ignores nonfinite numbers and objects. It creates no debug records without a `trace` callback.

`createDebugger().getState().timeline` includes all diagnostics. `createLiveDebugger().getState().debug` keeps the latest measurement per plugin with a zero-based `frameIndex`. A new session, reset or destruction clears the live measurements. `decisions` still contains only events and failures. Profiler dispatch counts include only gesture events.
