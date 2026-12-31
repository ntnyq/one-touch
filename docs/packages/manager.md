# @one-touch/manager

Pass `rules` to `useGesture` in [Vue](vue.md) or [React](react.md). Rerendering with equivalent rules preserves the current decision.

`reset()` and `destroy()` attempt every timer cancellation and plugin cleanup before reporting the first error. A trace failure cannot replace an earlier error. After a failed reset the manager accepts new sessions. Destruction remains permanent.

## Exports

Import these names from `@one-touch/manager` or `one-touch/manager`.

- **Functions** `createManager`, `createNestedGesture`, `createExclusiveRule`, `createRaceRule`, `createSequenceRule`, `createSimultaneousRule`
- **Types** `GestureClock`, `GestureTrace`, `CompositionRule`, `GestureManager`, `ManagerOptions`

Only `@one-touch/manager` exports the following members.

- **Functions** `createLogicalClock`
- **Types** `PluginRegistration`
- **Constants** `TRACE`

Use `ManagerOptions` for configuration and `GestureManager` for the result. Each `CompositionRule` groups at least two recognizers. `PluginRegistration` describes the plugin shape used by generic adapters.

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

At creation, a top-level plugin option replaces that plugin’s factory settings in full. Later, `updateOptions()` merges plain objects one level deep, including objects with a null prototype. Nested values are replaced as a whole.

When scheduling a host timer, the manager throws `RangeError` for delays above 2,147,483,647 ms. An injected `clock` can support longer finite delays.

- The `plugins` tuple determines subscriptions, callbacks, options and `extensions`. Reuse the same tuple across managers.
- Pass disjoint [composition rules](../guide/composition.md) to `rules`. Each group uses plugin names and resolves independently.
- Configure each plugin by name at the top level, as in `createManager({ plugins: [createPan()], pan: { threshold: 12 } })`. This replaces the entire factory configuration. Combine initial callbacks with listeners added via `subscribe()`. Call `unsubscribe()` to remove the pinch listener above.
- The manager calls `onInput` after recognizers process the current frame. See [core sessions](core.md) for input and lifecycle methods and the [extension protocol](../develop/plugin-protocol.md) for errors and cleanup.

Pass `clock` from replay to control plugin timers. The optional `trace` callback receives input, event, failure, reset and destroy records. See [Recording, playback and debugging](devtools.md).

## Prioritizing a second-contact drag

Use `createExclusiveRule('doubleTapPan', 'pan')` to prioritize zoom after a tap. The first tap survives until the next press. Ordinary pan events are dispatched when the higher priority recognizer fails.

## Coordinates before dispatch

`createManager({ plugins, mapPoint })` projects coordinates once before dispatch. All plugins and `onInput` see the same frame. The manager reserves `mapPoint` for coordinate conversion. A conversion error clears the session and pending timers before propagating.

## Integration and upgrades

When extracting a plugin list into a variable, keep the tuple with `const plugins = [createPan(), createPinch()] as const`. This preserves event inference for `manager.subscribe`.

[Release checks and compatibility](../develop/release.md)

## Runtime controls

Managers returned by `createManager` and the root `createGesture` accept `disable('pan')` and `enable('pan')`. Use a registered plugin name, e.g. `tap` controls all three tap events. Changing membership cancels the entire session, clears pending tasks and takes effect on the next press. Repeating the same named setting preserves the session. `pause()` and `resume()` alias `disable()` and `enable()` without arguments and preserve individual exclusions.

`gesture.updateOptions({ pan: { threshold: 12 } })` updates registered recognizers by name. Plain objects merge one level deep, so an existing `pan.axis` stays in effect. With `tap` installed, use `doubleTap` for matching limits. Set plugins, rules, callbacks, clock and coordinate mapping at creation. Use `subscribe()` to manage subscriptions.

Changed fields cancel the current session and clear pending work, including single taps and holds. New settings apply on the next press. Empty or unchanged updates preserve the session. Subscriptions, pause state and disabled plugins survive. All plugins run `setup` again, so read extensions from `gesture.extensions` after the update.

Unknown option names throw. If setup fails, the previous settings and session remain usable. Calls to `updateOptions()` after destruction have no effect.

## Logical clock

Only `@one-touch/manager` exports `createLogicalClock`. Read elapsed milliseconds with `clock.getTime()`, starting at zero. Use `getPendingCount()` and `clear()` to inspect and empty the queue. Exhaust `advanceTo(target)` to reach an absolute millisecond timestamp. Each yield gives the delay before the next deadline in milliseconds. Omit the target to drain the queue. Each advance runs at most 10,000 tasks.

## Ownership and subscriptions

Bind `createNestedGesture(candidates, native?, options?)` once. Provide dedicated { gesture, accepts? } entries in descending priority order. On initial press and each move, returning false from accepts(frame, delta) yields to the next candidate until release. At a boundary the previous owner receives cancellation and the next starts at the preceding coordinates before receiving the move. Keep committed offsets on handoff. Returning true from native(frame, delta) yields the remaining session to the host. Set touch-action before input, for example pan-y for vertical page scrolling. Destroying the router resets its managers. Destroy them separately.

`gesture.once(name, listener)` accepts registered event names and returns an unsubscribe function. It detaches before invocation, including when the listener throws.

In `createNestedGesture`, `accepts(frame, delta)` can return a boolean or the signed displacement to consume. Each component must lie between zero and its input component. At 40 px with a 50 px limit, return `{ x: 10, y: 0 }` for a 30 px rightward move. The child receives a boundary move and cancellation. The parent starts there and receives the remaining 20 px in the same frame. Set both `pan.threshold` values to 0 for immediate feedback. Keep committed offsets on handoff. By default, priority resets on the next press. Calling `cancel()` clears pending work in every candidate.

Use `createNestedGesture(candidates, native, { reselectOnDirectionChange: true })` to reconsider higher priorities on reversal or a dominant axis change. Pass `undefined` for an unused native callback. The default is one-way handoff. A parent stays active if higher priorities decline. Native reservation lasts until release. A synthetic start marks `isHandoff` to suppress taps and holds. Reset attempts every candidate before rethrowing the first cleanup error.

A handoff starts at a synthetic boundary. On the first frame, reject `isHandoff === true` in custom edge recognizers and call `fail()` to release competitors. Built-in edge swipes require a physical edge press. If `native`, `accepts` or a synchronous callback throws, the router clears all candidates and pending timers before rethrowing the original error. Resume with a fresh press. Cancellation and disabling forward cancellation to the active owner and reset the other candidates once. Destruction silently resets the candidates.
