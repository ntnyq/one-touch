# @one-touch/plugin

Reuse plugin definitions in the `plugins` option of [Vue](vue.md) or [React](react.md) `useGesture`. Each mount runs its own `setup`. Server rendering skips setup.

Return `blockNative` from `setup` to reserve native actions for a plugin. For example, `blockNative: { panX: true }` reserves horizontal movement. Derive the flags from resolved options. Omitted flags add no restrictions.

## Exports

Import these names from `@one-touch/plugin` or `one-touch/plugin`.

- **Functions** [`definePlugin`](../api/plugin.md#define-plugin), [`event`](../api/plugin.md#event)
- **Constants** [`PLUGIN_PROTOCOL`](../api/plugin.md#plugin-protocol)
- **Types** [`AdvancedOptions`](../api/plugin-options.md#advanced-options), [`Edge`](../api/plugin-options.md#edge), [`BuiltinOptions`](../api/plugin-options.md#builtin-options), [`EventName`](../api/plugin-registry.md#event-name), [`GestureEventMap`](../api/plugin-registry.md#gesture-event-map), [`GestureExtensionMap`](../api/plugin-registry.md#gesture-extension-map), [`GestureOptionsMap`](../api/plugin-registry.md#gesture-options-map), [`GesturePlugin`](../api/plugin.md#gesture-plugin), [`GesturePluginMap`](../api/plugin-registry.md#gesture-plugin-map), [`MotionEvent`](../api/motion-events.md#motion-event), [`PinchEvent`](../api/motion-events.md#pinch-event), [`PluginContext`](../api/plugin-context.md#plugin-context), [`PluginDebugValue`](../api/plugin-context.md#plugin-debug-value), [`PluginDefinition`](../api/plugin.md#plugin-definition), [`PluginDependency`](../api/plugin.md#plugin-dependency), [`PluginHooks`](../api/plugin-context.md#plugin-hooks), [`PluginMeta`](../api/plugin.md#plugin-meta), [`RotateEvent`](../api/motion-events.md#rotate-event), [`TransformEvent`](../api/motion-events.md#transform-event), [`TwoFingerPanEvent`](../api/motion-events.md#two-finger-pan-event)

Only `@one-touch/plugin` exports the following members.

- **Constants** [`CALLBACK_PREFIX`](../api/plugin-context.md#callback-prefix), [`POINTER_COUNT`](../api/plugin-options.md#pointer-count), [`EDGE`](../api/plugin-options.md#edge-constant), [`AXIS`](../api/plugin-options.md#axis), [`DIRECTION`](../api/plugin-options.md#direction), [`VELOCITY_MODE`](../api/plugin-options.md#velocity-mode)
- **Types** [`CallbackName`](../api/plugin-context.md#callback-name), [`GestureCallbacks`](../api/plugin-context.md#gesture-callbacks)

`definePlugin` accepts a `PluginDefinition` and returns a `GesturePlugin` with `PLUGIN_PROTOCOL` set to 1. `CALLBACK_PREFIX` is `'on'`. `POINTER_COUNT.single` is 1 and `POINTER_COUNT.pair` is 2. `CallbackName<'tap'>` resolves to `'onTap'`, and `GestureCallbacks<Events>` maps event payloads to optional callbacks.

Existing `AdvancedOptions` objects can omit `multiFingerTap`, `multiFingerLongPress` and `multiFingerPan`. Set `pointers` on each option to specify the contact count. `GestureEventMap` maps `multiFingerTap` and `multiFingerLongPress` to `GestureFrame` and `multiFingerPanStart`, `multiFingerPan`, `multiFingerPanEnd` and `multiFingerPanCancel` to `MotionEvent`.

With `pointerCancel: 'contact'` on the manager, partial cancellation reaches plugin `onFrame` and manager `onInput`. Only terminal cancellation invokes the plugin’s `onCancel` hook and clears the session.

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

## Example

Declare the configuration type under the plugin name in `GestureOptionsMap`. After registration, configure both `frameLogger` and `pan` under `options`. The observer reads its own log prefix through `setup({ options })`.

```ts
import { createManager } from 'one-touch/manager'
import { definePlugin } from 'one-touch/plugin'
import { createPan } from 'one-touch/recognizers'

declare module 'one-touch/plugin' {
  interface GestureOptionsMap {
    frameLogger: { prefix: string }
  }
}

const frameLogger = definePlugin({
  name: 'frameLogger',
  events: [],
  setup({ options }) {
    return {
      onFrame(frame) {
        console.log(options?.prefix ?? 'input', frame.type, frame.timeStamp)
      },
    }
  },
})

const manager = createManager({
  plugins: [frameLogger, createPan()],
  options: {
    frameLogger: { prefix: 'canvas' },
    pan: { threshold: 12 },
  },
})
```

## Recognizer context

`definePlugin` accepts the following configuration and metadata fields.

- `defaults` provides local defaults or fields from `GestureOptionsMap`. The options object and fields with concrete defaults are defined during resolution.
- The manager calls `resolveOptions(options)` synchronously once per installation before `setup`. Its return value determines the value and type of `context.options`. Omitting the resolver passes the merged settings through. If resolution throws during an update, the previous installation remains active.
- `meta` accepts a `PluginMeta` with optional `description`, `version` and readonly string array `tags`. The plugin version is independent of `PLUGIN_PROTOCOL`.

Plugins declaring `defaults` shallow-merge plain objects in increasing precedence order from `defaults` to factory `options`, manager settings and `updateOptions()` patches. Fields set to `undefined` are skipped. Explicit `0` and `false` are preserved. Nested values are replaced as a whole by default. The tap plugin uses `mergeOptions` to merge `tap.doubleTap.interval` and `tap.doubleTap.distance` independently. Without `defaults`, manager settings still replace the entire factory value at creation and subsequent patches shallow-merge plain objects.

`setup(context)` receives a `PluginContext` and returns `PluginHooks`. Use the optional `reset` and `destroy` hooks to clear session state and release resources.

Keep instance state in `setup`. Call `isEventNeeded(name)` to check for subscribers or participation in a competition. Use `emit` for declared events and `schedule` for delayed work. Its cancellation function is idempotent. Call `fail()` before activation to withdraw from the current competition. The `getShared` cache keys values by initializer identity. Explicitly grouped recognizers each have their own cache.

See the [plugin API](../develop/plugin-api.md) for custom events and instance methods. The [composition guide](../guide/composition.md) shows how to give an edge drag priority over a regular drag.

Use `schedule` for replayable timers. Call `fail(reason?)` before activation to explain a withdrawal. Keep private data out of the reason. See [Recording, playback and debugging](devtools.md).

`AdvancedOptions` maps optional plugin names to settings. `Edge` derives from the four values of the standalone package constant `EDGE`.

## Session filters and input hooks

`enabled` defaults to `true`. Setting it to `false` still runs `setup`. Call `manager.enable(name)` to activate the plugin. Option updates preserve the manager's enabled state. For each enabled plugin the manager checks the optional predicates `enabled(frame, options)` and then `apply(frame, options)` once per session with the first frame and resolved options. A false result skips further checks, withdraws the plugin from competition, cancels pending tasks and resets its state. The next session checks again.

Return an input hook or an extension from `setup`, or subscribe to a dependency. Use `onStart` for the first frame, `onMove` for movement, `onEnd` for the final normal release and `onCancel` for cancellation. The optional `onFrame` runs after the phase hook if dispatch continues and the plugin remains eligible. Additional contacts and partial releases invoke only `onFrame`.

## Plugin cleanup

Register cleanup functions synchronously during `setup`. Each reset runs the returned `reset()` hook followed by `onReset(fn)` callbacks in registration order. Teardown runs `destroy()` followed by `onDispose(fn)` callbacks once each in reverse registration order. Direct destruction skips reset, so register cleanup for both phases when needed.

Call `onDispose` as soon as you acquire a resource. If `setup` throws, the manager releases registered resources from that plugin before unwinding earlier plugins in reverse order. Cleanup continues after errors. The original installation or dispatch error takes precedence over the first cleanup error. A successful `updateOptions()` releases the old installation. Failed setup releases the replacement and keeps the original active.

## Matching across sessions

`tap`, `multiTap` and `doubleTapPan` enable this option. The default is `false`. With `shouldPreserveOnRelease: true`, releasing without an event cancels tasks from that round and keeps matching history. A previous winner can still confirm its result. For example, a subsequent drag leaves the previous `singleTap` pending. Calling `cancel()`, `reset()` or `destroy()` clears all pending confirmations.

## Frame and host coordinates

Read `frame.center` and the contact lists in the coordinate system selected by the manager. A host event in `frame.rawEvent` retains its original units. A plugin named `mapPoint` reads its settings from `options.mapPoint`.

## Integration and upgrades

Keep the plugin and manager packages on the same release. `PLUGIN_PROTOCOL` identifies the runtime protocol independently of the npm package version.

[Release checks and compatibility](../develop/release.md)

## Pan intent and velocity

Only `@one-touch/plugin` exports `AXIS` (auto, x, y) and `DIRECTION` (none, left, right, up, down). Values match their keys.

`pan.axis` accepts `'auto'` (default), `'x'` or `'y'`. At `axisThreshold`, the larger absolute displacement determines the initial axis. Ties favor x. The default of 0 defers the decision to `threshold` (default 8). An initial mismatch withdraws pan for the session. Both thresholds must be met before `panStart`.

`transform.shouldPreserveMotion` defaults to `true` and retains accumulated motion across contact changes. Set it to `false` to restart the transform when contacts change.

Pan events carry `isIntentional: true` and the first decision as `initialDirection`. In auto mode, `axis` follows total displacement. A specified axis or `shouldLockAxis: true` fixes the axis and restricts `direction` to that component of the frame delta. Locking defaults to `false`. Both components of `movement` and `delta` remain available. The platform controls native scrolling.

`MotionEvent.velocity` and swipe recognition still use average velocity. `instantaneousVelocity` measures the frame delta per millisecond and `speed` is its magnitude. `direction` reports `left`, `right`, `up`, `down` or `none` at rest. `releaseVelocity` smooths each component by elapsed time and resets it on reversal. Two identical positions at least 60 ms apart clear momentum. Equal timestamps give zero instantaneous velocity and retain the last release estimate.

## Contact events

The built-in `GestureEventMap` maps `multiTouchStart` and `multiTouchEnd` to the current GestureFrame. The corresponding callbacks are `onMultiTouchStart` and `onMultiTouchEnd`.

## Swipe filters and optional gestures

`swipe.direction` accepts `left`, `right`, `up` or `down`. Omit it to allow all directions. `axis` accepts `auto` (default), `x` or `y`. At release the dominant axis follows total displacement, with horizontal winning ties. `maxAngle` limits deviation from that axis to 0–45 degrees (default 45). All filters must match. `minDuration` defaults to 0 ms and cannot exceed `maxDuration`. Actual duration must be positive.

`twoFingerTap` and `multiFinger*` accept `maxPressInterval` between first and last press. Two-finger taps, multi-finger taps, repeated group taps and multi-finger swipes also accept `maxReleaseInterval` between first and last lift. Both limits are inclusive milliseconds and default to `Infinity`.

Optional fields added to `AdvancedOptions` include `edgePan`, `flick`, `forcePress`, `multiFingerMultiTap`, `panHold`.

| Factory                     | Options and events                                                                                                                                                                                                                                                                         |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `createFlick`               | Fires `onFlick` when the magnitude of `releaseVelocity` is positive and reaches `velocity` (default 0.5 units/ms). No minimum travel.                                                                                                                                                      |
| `createEdgePan`             | Defaults to `edge: 'left'`, `boundary: 0`, `inset: 24`, `threshold: 8`. Inward travel from the strip must reach the threshold and exceed transverse travel. Emits `onEdgePanStart`, `onEdgePan`, then `onEdgePanEnd` or `onEdgePanCancel`. Supply the actual boundary for right or bottom. |
| `createPanHold`             | After `threshold: 8` units of travel, fires `onPanHold` once after `delay: 500` ms at rest. Moving beyond `tolerance: 4` restarts the timer at the new position.                                                                                                                           |
| `createForcePress`          | Fires `onForcePress` once when one contact reaches `pressure: 0.75`. Set a threshold above 0 and at most 1. Missing pressure never activates.                                                                                                                                              |
| `createMultiFingerMultiTap` | Defaults to `pointers: 2`, `count: 2`, `maxDuration: 250` ms per tap and `tolerance: 10` per finger. Consecutive final lifts must be within `interval: 300` ms and final centroids within `distance: 24`. Resets the count after `onMultiFingerMultiTap`.                                  |

The first three deliver `MotionEvent`. The last two deliver `GestureFrame`.

## Pan, tap and swipe options

- `pan.threshold` defaults to 8 units of radial travel. With `[x, y]`, the absolute dominant component must reach its corresponding threshold. Horizontal wins ties. `doubleTapPan.threshold` supports both forms.
- `pan.axisAngle` limits deviation at the initial axis decision to 0–45 degrees (default 45). Excess deviation rejects the drag for this session. `activationDelay` defaults to 0 ms. Activation requires a qualifying move at or after the delay.
- `pan.maxPointers` defaults to 1 and must be a positive safe integer. When additional fingers are allowed, the first finger supplies the center and motion. Exceeding the limit or lifting the first finger while others remain cancels an active drag.
- `pan.filterTaps` defaults to false. Enable it to require travel strictly beyond the shared `tap.tolerance` (10 without shared tap state). `pan.velocityWindow` controls only pan release smoothing (60 ms by default, 0 disables smoothing). Both time settings require finite nonnegative values.
- `tap.minDuration` is inclusive, defaults to 0 ms and cannot exceed `maxDuration`. It also applies to `multiTap`, the first tap of `doubleTapPan`, `twoFingerTap`, `multiFingerTap` and `multiFingerMultiTap`. Each tap is timed separately from first press to final release.
- `swipe.velocityMode` compares average speed by default (`'average'`). Choose `'release'` to compare release speed. Direction still follows cumulative travel. Both velocity fields remain available.

Only `@one-touch/plugin` exports `VELOCITY_MODE` with `average` and `release`.

## Hold zoom and multi-finger transforms

`AdvancedOptions` adds `longPressZoom` (`delay`, `tolerance`, `distancePerDoubling`) and `multiFingerTransform` (`pointers`, `maxPressInterval`). `BuiltinEvents` covers start, update, end and cancel for both. Zoom exposes `origin`, `scale` and `deltaScale`. Group transforms use `TransformEvent`.

## Single-contact strokes

`AdvancedOptions` supports radius and closure limits for `circle` and a directed template and error limit for `pathGesture`. In `BuiltinEvents`, `circle` adds `circleCenter`, `radius` and `clockwise`, while `pathGesture` adds `pathLength` and `error`.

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

## Plugin registration order

For explicit registrations, pass overrides in `options[name]`. Keep `plugins`, `rules`, callbacks, clocks and tracing at the top level. Call `updateOptions({ pan: { threshold: 8 } })` with the settings map directly when `pan` is installed.

Refer to preset providers by name. For example, `requires: ['pan']` enables `subscribe('panEnd', listener)`. Named dependencies on `tap` and `longPress` expose `hasPendingTap()` and `isPending()` through `getExtension`. A new factory call creates a different object.

## Plugin diagnostics

Call `debug(label, value)` in an input hook or a scheduled callback. `PluginDebugValue` from `one-touch/plugin` or `@one-touch/plugin` accepts strings, numbers, booleans and `null`. The manager ignores nonfinite numbers and objects. It creates no debug records without a `trace` callback.

In `trace(entry)`, narrow `GestureTrace` with `entry.kind === 'debug'` to read `plugin`, `label`, the scalar `value` and logical `timeStamp` in milliseconds. Diagnostics arrive synchronously in call order without emitting gestures or changing arbitration.
