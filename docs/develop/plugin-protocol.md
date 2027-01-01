# Extension protocol v1

This document defines runtime behavior independently of the [plugin API](plugin-api.md). The protocol version is independent of the npm package version.

Before registration, `definePlugin` converts an event dictionary to an array with `Object.keys(events)`. Array declarations pass through unchanged. Both use protocol 1 and the same collision checks.

Use the [third-party plugin template](plugin-template.md) to verify independent installation, protocol versions and published declarations.

## Registration and dispatch

Use [`validatePlugins(plugins, rules?)`](plugin-api.md#registration-diagnostics) to check the same declarations before installation. It preserves registration order, checks that optional `mergeOptions` and `resolveOptions` hooks are functions, skips their execution and `setup`, and reports dependency cycles with their full paths. Installation still throws the first error in validation order.

1. Snapshot the ordered plugin list. Validate all definitions before any setup. Require protocol 1, unique nonempty names, callable setup functions and an events array with unique names and unique callback spellings excluding onInput. Reject duplicate events even with identical payload types. Plugin names can match generated callbacks because settings use a separate map. Fixed tuples also receive [type checks](plugin-api.md#event-conflicts).
2. Call setup once per plugin per installation in registration order with separate contexts and timer sets. Emitting during setup is prohibited. On failure cancel scheduled tasks, destroy successfully initialized plugins in reverse order and rethrow the original error.
3. Ignored core inputs invoke no hooks. On the first frame, evaluate session filters in registration order before dispatch. Deliver each readonly frame to eligible plugins in registration order, running each phase hook before its `onFrame`. Call the application `onInput` once afterward. Added contacts and partial releases invoke only `onFrame`. Cancellation invokes `onCancel` and the final normal release invokes `onEnd`.
4. Reject attempts to emit undeclared events. Notify a snapshot of subscribers synchronously in subscription order. Subscription changes apply to the next event. Unsubscribe is idempotent. Destruction immediately interrupts remaining notifications.
5. Plugins run in parallel by default. Set `rules: [createRaceRule('pan', 'swipe')]` to resolve conflicts. Each group needs at least two registered event producers and each name may appear only once. The manager validates groups by plugin name. The `getShared` helper caches by initializer identity per manager. Competitors keep separate state.

| Rule factory             | Behavior                                                                                                |
| ------------------------ | ------------------------------------------------------------------------------------------------------- |
| `createSimultaneousRule` | Allow parallel emissions                                                                                |
| `createExclusiveRule`    | Buffer lower-priority events until earlier candidates fail                                              |
| `createRaceRule`         | The first emitter wins. Reset competitors and cancel their timers                                       |
| `createSequenceRule`     | Activate in argument order. Premature emission disqualifies that stage and later stages for the session |

Import rule helpers from `one-touch/manager`. Call `fail(reason?)` before activation to withdraw. Normal release resolves remaining candidates.

`isEventNeeded(name)` reports whether an event has subscribers or participates in competition. The preset starts hold and delayed tap timers only when needed. See [gesture composition](../guide/composition.md).

## Lifecycle

| Operation                | Frames and cleanup                                                                                                                                                                                        |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Normal end               | Dispatch the frame and preserve timers and state across sessions for delayed single taps and double taps                                                                                                  |
| Input cancel or cancel() | Dispatch one cancellation frame when active, then clear timers and invoke reset. Explicit cancellation also cleans up while idle                                                                          |
| reset()                  | Silently clear core, timers and plugin state, preserving subscriptions. DOM unbinding uses this path                                                                                                      |
| disable() / enable()     | Cancel and pause input, then reuse instances on resume                                                                                                                                                    |
| updateOptions(patch)     | On a change, set up all plugins first. On success cancel the session, clear timers, switch settings and destroy old plugins in reverse order. Setup failure preserves the session. Ignore nested updates. |
| destroy()                | Silently stop core, cancel timers, invoke destroy in reverse order and remove subscriptions. Repeated calls have no effect                                                                                |

Reset runs in registration order. Destroy releases all plugin resources independently of reset. Neither cleanup hook may emit or schedule work. Destruction invalidates contexts and ignores late tasks and input.

Schedule accepts a finite nonnegative delay in milliseconds on the manager clock and returns an idempotent cancellation function. Tasks run after the current dispatch at the earliest. Plugins cancel their own long press tasks on excess movement or normal lift. The manager enforces cleanup as listed above and can substitute a replay clock.

## Reentrancy and errors

- Reject nested feed during frame processing, scheduled tasks or listeners. Calling cancel during an active session synchronously dispatches cancellation and interrupts the original frame. Reset and destroy immediately interrupt dispatch, including later plugins and onInput. Ignore repeated cleanup requests during cleanup.
- When a frame hook, task or listener throws, stop dispatch, silently reset the session and plugins and rethrow the original error. The clock environment receives task errors. Cancellation cleans up once. Disable remains effective after errors.
- Continue cleanup after a hook fails. Preserve the original error or throw the first cleanup error if there was no earlier failure. Plugins release external resources acquired during failed setup.

## Compatibility and conformance

After the first release, optional additions may retain v1 when existing behavior stays unchanged. Increment the version for changes to frame order, lifecycle semantics or required fields. Reject unknown versions before initialization and report the plugin name, received version and supported versions. Test inference for API changes and the following outcomes for protocol changes.

| Case                                                           | Expected outcome                                             |
| -------------------------------------------------------------- | ------------------------------------------------------------ |
| Second plugin has an incompatible version or conflicting event | Neither setup runs                                           |
| Two managers share a definition                                | Resetting one preserves the other’s timers and subscriptions |
| A emits and B observes                                         | A’s listener runs before B and then onInput                  |
| Idle cancellation after a tap                                  | No extra cancel frame or delayed single tap                  |
| Listener destroys manager                                      | No later listeners, plugins or timers run                    |
| Cancellation callback throws                                   | All plugins clean up and input can resume after enabling     |

## Matching across sessions

`tap`, `multiTap` and `doubleTapPan` enable this option. The default is `false`. With `shouldPreserveOnRelease: true`, releasing without an event cancels tasks from that round and keeps matching history. A previous winner can still confirm its result. For example, a subsequent drag leaves the previous `singleTap` pending. Calling `cancel()`, `reset()` or `destroy()` clears all pending confirmations.

## Plugin dependencies and subscriptions

Declare required providers in `requires` and optional providers in `optional` on `definePlugin`. Install the same plugin objects before the consumer so TypeScript can infer the result of `getExtension(name)` and the payload of `subscribe(event, listener)`. String references use `GestureExtensionMap` for extensions and `GesturePluginMap` or a matching registered event name for events.

When an optional provider is absent, `getExtension(name)` returns `undefined` and `subscribe(event, listener)` returns an idempotent no-op. Every installed dependency must precede its consumer. For inline `plugins` arrays, `createManager` infers the tuple and checks dependency order, missing requirements, duplicate registrations and event or callback name conflicts. Use `as const` to preserve order in a separate variable. The manager checks dynamic arrays and object identity at runtime.

Before any setup, the manager rejects missing requirements and duplicate, self, circular, out-of-order or mismatched references. Registration order stays fixed. Subscribe only during setup and only to direct providers. After arbitration, application listeners run first, then eligible plugins synchronously in subscription order. Disabled, filtered or eliminated consumers are skipped. Subscriptions count toward `isEventNeeded` and survive reset. The returned unsubscribe function is idempotent. Failed setup, replacement and destruction dispose the affected installation’s subscriptions.

## Plugin diagnostics

Call `debug(label, value)` in an input hook or a scheduled callback. `PluginDebugValue` from `one-touch/plugin` or `@one-touch/plugin` accepts strings, numbers, booleans and `null`. The manager ignores nonfinite numbers and objects. It creates no debug records without a `trace` callback.

In `trace(entry)`, narrow `GestureTrace` with `entry.kind === 'debug'` to read `plugin`, `label`, the scalar `value` and logical `timeStamp` in milliseconds. Diagnostics arrive synchronously in call order without emitting gestures or changing arbitration.

Only active dispatches produce records. Calls during setup, cleanup or after interruption are ignored.
