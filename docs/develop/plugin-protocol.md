# Extension protocol v1

This document defines runtime behavior independently of the [plugin API](plugin-api.md). The protocol version is independent of the npm package version.

## Registration and dispatch

1. Snapshot the ordered plugin list. Validate all definitions before any setup. Require protocol 1, unique nonempty names, callable setup functions and an events array with unique names and unique callback spellings excluding onInput. Reject duplicate keys even with identical payload types. Identify the plugins and key in the error.
2. Call setup once per plugin per installation in registration order with separate contexts and timer sets. Emitting during setup is prohibited. On failure cancel scheduled tasks, destroy successfully initialized plugins in reverse order and rethrow the original error.
3. Core processes feed. Ignored inputs invoke no hooks. Deliver each accepted frame synchronously to onFrame in registration order, then call the application onInput once. Treat shared frames as readonly. Track contacts by id and check isLast for completion. Partial lifts continue the session.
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

`multiTap` and `doubleTapPan` set `shouldPreserveOnRelease: true` in the `PluginHooks` returned by setup. When normal release ends a competition without an emission from the plugin, the manager cancels its tasks and preserves its tap history. The default is `false`. Explicit failure, elimination by another recognizer, cancellation and reset clear the history.
