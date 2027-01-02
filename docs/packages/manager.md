# @one-touch/manager

Pass `rules` to `useGesture` in [Vue](vue.md) or [React](react.md). Rerendering with equivalent rules preserves the current decision.

`reset()` and `destroy()` attempt every timer cancellation and plugin cleanup before reporting the first error. A trace failure cannot replace an earlier error. After a failed reset the manager accepts new sessions. Destruction remains permanent.

Call `observeNativeBehavior(listener)` for an immediate snapshot of enabled plugins’ restrictions. Any `true` flag reserves that action. The manager recomputes after enablement changes, pause, resume and successful configuration replacements. Call the returned function to unsubscribe. Destruction clears observers.

## Exports

Import these names from `@one-touch/manager` or `one-touch/manager`.

- **Functions** [`createManager`](../api/manager.md#create-manager), [`validatePlugins`](../api/registrations.md#validate-plugins), [`createNestedGesture`](../api/manager.md#create-nested-gesture), [`createExclusiveRule`](../api/composition.md#create-exclusive-rule), [`createRaceRule`](../api/composition.md#create-race-rule), [`createSequenceRule`](../api/composition.md#create-sequence-rule), [`createSimultaneousRule`](../api/composition.md#create-simultaneous-rule)
- **Types** [`GestureClock`](../api/manager.md#gesture-clock), [`GestureTrace`](../api/manager.md#gesture-trace), [`CompositionRule`](../api/composition.md#composition-rule), [`GestureManager`](../api/manager.md#gesture-manager), [`ManagerOptions`](../api/manager.md#manager-options), [`PluginDiagnostic`](../api/registrations.md#plugin-diagnostic)

Only `@one-touch/manager` exports the following members.

- **Functions** [`createLogicalClock`](../api/manager.md#create-logical-clock)
- **Types** [`CheckedPlugins`](../api/registrations.md#checked-plugins), [`PluginRegistration`](../api/registrations.md#plugin-registration), [`PluginInspection`](../api/registrations.md#plugin-inspection), [`PluginEvents`](../api/registrations.md#plugin-events)
- **Constants** [`TRACE`](../api/manager.md#trace)

Use `ManagerOptions` for configuration and `GestureManager` for the result. Each `CompositionRule` groups at least two recognizers. `PluginRegistration` describes the plugin shape used by generic adapters.

The `plugins` tuple supplies local settings to `updateOptions`, payloads to callbacks, `once` and `subscribe`, and instance methods to `extensions`. Import `PluginEvents` from `@one-touch/manager` to look up a payload as `PluginEvents<typeof plugin>['increment']` for a plugin declaring `increment`.

For dynamic lists, call `validatePlugins(plugins, rules)` before `createManager`. The [diagnostic codes](../develop/plugin-api.md#registration-diagnostics) identify conflicting names, missing or mismatched providers, order errors, cycles and invalid rules. Validation leaves the inputs unchanged and skips option resolution and setup.

With `pointerCancel: 'contact'` on the manager, partial cancellation reaches plugin `onFrame` and manager `onInput`. Only terminal cancellation invokes the plugin’s `onCancel` hook and clears the session.

## Example

Import `createManager` from `one-touch/manager` and create one instance per surface. This configuration allows pinch and rotation together while the first of pan and long press wins.

```ts
import {
  createManager,
  createRaceRule,
  createSimultaneousRule,
} from 'one-touch/manager'
import {
  createLongPress,
  createPan,
  createPinch,
  createRotate,
} from 'one-touch/recognizers'

const manager = createManager({
  plugins: [createPinch(), createRotate(), createPan(), createLongPress()],
  rules: [
    createSimultaneousRule('pinch', 'rotate'),
    createRaceRule('pan', 'longPress'),
  ],
})
const unsubscribe = manager.subscribe('pinch', event =>
  console.log(event.scale),
)
```

## Configuration and lifecycle

Plugins declaring `defaults` shallow-merge plain objects in increasing precedence order from `defaults` to factory `options`, manager settings and `updateOptions()` patches. Fields set to `undefined` are skipped. Explicit `0` and `false` are preserved. Nested values are replaced as a whole by default. The tap plugin uses `mergeOptions` to merge `tap.doubleTap.interval` and `tap.doubleTap.distance` independently. Without `defaults`, manager settings still replace the entire factory value at creation and subsequent patches shallow-merge plain objects.

When scheduling a host timer, the manager throws `RangeError` for delays above 2,147,483,647 ms. An injected `clock` can support longer finite delays.

- The `plugins` tuple determines subscriptions, callbacks, options and `extensions`. Reuse the same tuple across managers.
- Pass disjoint [composition rules](../guide/composition.md) to `rules`. Each group uses plugin names and resolves independently.
- Configure each plugin under `options`, as in `createManager({ plugins: [createPan()], options: { pan: { threshold: 12 } } })`. Combine initial callbacks with listeners added via `subscribe()`. Call `unsubscribe()` to remove the pinch listener above.
- The manager calls `onInput` after recognizers process the current frame. See [core sessions](core.md) for input and lifecycle methods and the [extension protocol](../develop/plugin-protocol.md) for errors and cleanup.

Pass `clock` from replay to control plugin timers. The optional `trace` callback receives input, event, debug, failure, reset, destroy and optional lifecycle records. See [Recording, playback and debugging](devtools.md).

## Prioritizing a second-contact drag

Use `createExclusiveRule('doubleTapPan', 'pan')` to prioritize zoom after a tap. The first tap survives until the next press. Ordinary pan events are dispatched when the higher priority recognizer fails.

## Coordinates before dispatch

`createManager({ plugins, mapPoint })` projects coordinates once before dispatch. All plugins and `onInput` see the same frame. The manager reserves `mapPoint` for coordinate conversion. A conversion error clears the session and pending timers before propagating.

## Integration and upgrades

When extracting a plugin list into a variable, keep the tuple with `const plugins = [createPan(), createPinch()] as const`. This preserves event inference for `manager.subscribe`.

[Release checks and compatibility](../develop/release.md)

## Runtime controls

Managers returned by `createManager` and the root `createGesture` accept `disable('pan')` and `enable('pan')`. Use a registered plugin name, e.g. `tap` controls all three tap events. Changing membership cancels the entire session, clears pending tasks and takes effect on the next press. Repeating the same named setting preserves the session. Call `disable()` to stop all input. Call `enable()` to accept new presses while keeping individually disabled plugins off.

`gesture.updateOptions({ pan: { threshold: 12 } })` updates registered recognizers by name. Plain objects merge one level deep, so an existing `pan.axis` stays in effect. With `tap` installed, call `updateOptions({ tap: { doubleTap: { distance: 16 } } })` to change the distance while preserving the interval. Set plugins, rules, callbacks, clock and coordinate mapping at creation. Use `subscribe()` to manage subscriptions.

Changed fields cancel the current session and clear pending work, including single taps and holds. New settings apply on the next press. Empty or unchanged updates preserve the session. Subscriptions, pause state and disabled plugins survive. All plugins run `setup` again, so read extensions from `gesture.extensions` after the update.

Unknown option names throw. If setup fails, the previous settings and session remain usable. Calls to `updateOptions()` after destruction have no effect.

## Logical clock

Only `@one-touch/manager` exports `createLogicalClock`. Read elapsed milliseconds with `clock.getTime()`, starting at zero. Use `getPendingCount()` and `clear()` to inspect and empty the queue. Exhaust `advanceTo(target)` to reach an absolute millisecond timestamp. Each yield gives the delay before the next deadline in milliseconds. Omit the target to drain the queue. Each advance runs at most 10,000 tasks.

## Ownership and subscriptions

Bind `createNestedGesture(candidates, options?)` once. Provide dedicated { gesture, accepts? } entries in descending priority order. On initial press and each move, returning false from accepts(frame, delta) yields to the next candidate until release. At a boundary the previous owner receives cancellation and the next starts at the preceding coordinates before receiving the move. Keep committed offsets on handoff. Returning true from options.native(frame, delta) yields the remaining session to the host. Set touch-action before input, for example pan-y for vertical page scrolling. Destroying the router resets its managers. Destroy them separately.

`gesture.once(name, listener)` accepts registered event names and returns an unsubscribe function. It detaches before invocation, including when the listener throws.

In `createNestedGesture`, `accepts(frame, delta)` can return a boolean or the signed displacement to consume. Each component must lie between zero and its input component. At 40 px with a 50 px limit, return `{ x: 10, y: 0 }` for a 30 px rightward move. The child receives a boundary move and cancellation. The parent starts there and receives the remaining 20 px in the same frame. Set both `pan.threshold` values to 0 for immediate feedback. Keep committed offsets on handoff. By default, priority resets on the next press. Calling `cancel()` clears pending work in every candidate.

Use `createNestedGesture(candidates, { reselectOnDirectionChange: true })` to reconsider higher priorities on reversal or a dominant axis change. Add `native` to the same object to reserve scrolling for the host. The default is one-way handoff. A parent stays active if higher priorities decline. Native reservation lasts until release. A synthetic start marks `isHandoff` to suppress taps and holds. Reset attempts every candidate before rethrowing the first cleanup error.

A handoff starts at a synthetic boundary. On the first frame, reject `isHandoff === true` in custom edge recognizers and call `fail()` to release competitors. Built-in edge swipes require a physical edge press. If `native`, `accepts` or a synchronous callback throws, the router clears all candidates and pending timers before rethrowing the original error. Resume with a fresh press. Cancellation and disabling forward cancellation to the active owner and reset the other candidates once. Destruction silently resets the candidates.

## Session filters and input hooks

`enabled` defaults to `true`. Setting it to `false` still runs `setup`. Call `manager.enable(name)` to activate the plugin. Option updates preserve the manager's enabled state. For each enabled plugin the manager checks the optional predicates `enabled(frame, options)` and then `apply(frame, options)` once per session with the first frame and resolved options. A false result skips further checks, withdraws the plugin from competition, cancels pending tasks and resets its state. The next session checks again.

Return an input hook or an extension from `setup`, or subscribe to a dependency. Use `onStart` for the first frame, `onMove` for movement, `onEnd` for the final normal release and `onCancel` for cancellation. The optional `onFrame` runs after the phase hook if dispatch continues and the plugin remains eligible. Additional contacts and partial releases invoke only `onFrame`.

## Plugin cleanup

With `shouldPreserveOnRelease: true`, releasing without an event cancels tasks from that round and keeps matching history. A previous winner can still confirm its result. For example, a subsequent drag leaves the previous `singleTap` pending. Calling `cancel()`, `reset()` or `destroy()` clears all pending confirmations.

Call `onDispose` as soon as you acquire a resource. If `setup` throws, the manager releases registered resources from that plugin before unwinding earlier plugins in reverse order. Cleanup continues after errors. The original installation or dispatch error takes precedence over the first cleanup error. A successful `updateOptions()` releases the old installation. Failed setup releases the replacement and keeps the original active.

## Plugin dependencies and subscriptions

Declare required providers in `requires` and optional providers in `optional` on `definePlugin`. Install the same plugin objects before the consumer so TypeScript can infer the result of `getExtension(name)` and the payload of `subscribe(event, listener)`. Custom string references use `GestureExtensionMap` for extensions and `GesturePluginMap` or a matching registered event name for events.

When an optional provider is absent, `getExtension(name)` returns `undefined` and `subscribe(event, listener)` returns an idempotent no-op. Every installed dependency must precede its consumer. For inline `plugins` arrays, `createManager` infers the tuple and checks dependency order, missing requirements, duplicate registrations and event or callback name conflicts. Use `as const` to preserve order in a separate variable. The manager checks dynamic arrays and object identity at runtime.

Before any setup, the manager rejects missing requirements and duplicate, self, circular, out-of-order or mismatched references. Registration order stays fixed. Subscribe only during setup and only to direct providers. After arbitration, application listeners run first, then eligible plugins synchronously in subscription order. Disabled, filtered or eliminated consumers are skipped. Subscriptions count toward `isEventNeeded` and survive reset. The returned unsubscribe function is idempotent. Failed setup, replacement and destruction dispose the affected installation’s subscriptions.

## Plugin registration order

For explicit registrations, pass overrides in `options[name]`. Keep `plugins`, `rules`, callbacks, clocks and tracing at the top level. Call `updateOptions({ pan: { threshold: 8 } })` with the settings map directly when `pan` is installed.

For typed wrappers, `CheckedPlugins<Plugins, Prefix>` from `@one-touch/manager` checks the supplied tuple after an optional prefix of preinstalled plugins. Required providers and any installed optional providers must precede their consumers. Pass an inline tuple or preserve it with `as const`. TypeScript checks event names and generated callbacks across the tuple, including any preset plugins. The manager checks dynamic arrays and object identity before setup.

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

In `trace(entry)`, narrow `GestureTrace` with `entry.kind === 'debug'` to read `plugin`, `label`, the scalar `value` and logical `timeStamp` in milliseconds. Diagnostics arrive synchronously in call order without emitting gestures or changing arbitration. The standalone `@one-touch/manager` package exports `TRACE.debug`.
