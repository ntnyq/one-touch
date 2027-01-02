# @one-touch/bindings

[Vue](vue.md) and [React](react.md) manage this lifecycle for you. Install `@one-touch/bindings` directly when building an adapter for another framework.

If `binding.ref(element)` fails to attach browser listeners, call it again to retry. If detachment throws, `dispose()` still destroys the manager and rethrows the first error.

Set `touchAction: 'compute'` to derive scrolling and zoom from enabled recognizers. Use `only: ['pan']` and `pan: { axis: 'x' }` to keep vertical scrolling and viewport pinch zoom. Omit `touchAction` to preserve existing CSS. Explicit CSS values take precedence.

## Exports

- **Functions** [`createBinding`](../api/bindings.md#create-binding), [`createPluginBinding`](../api/bindings.md#create-plugin-binding)
- **Types** [`GestureBinding`](../api/bindings.md#gesture-binding), [`UseGestureOptions`](../api/bindings.md#use-gesture-options), [`PluginGestureOptions`](../api/bindings.md#plugin-gesture-options)

The controller exposes `binding: GestureBinding`, `update(options)` and `dispose()`. Pass `UseGestureOptions` to `update`.

## Example

```ts
import { createBinding } from '@one-touch/bindings'

export function mount(element: HTMLElement) {
  const controller = createBinding()
  controller.update({ onTap: event => console.log(event.center) })
  controller.binding.ref(element)
  return controller.dispose
}
```

- The first `update(options)` installs recognizers. Later updates apply new settings. Replacing callbacks alone preserves contacts and timers.
- Call `binding.ref(element)` to bind a browser element and pass `null` to detach. Use `binding.handlers` to forward mini program events.
- Call `dispose()` to release the current instance. A later `update` can mount it again. Calling `binding.gesture.destroy()` permanently stops the binding. Late input after unmount is ignored.

Bindings forward `clock`, `trace` and `lifecycleNow`. Keep the timing function stable to avoid recreating the manager. Replacing a trace callback preserves the session. Changing clock identity or toggling tracing recreates the manager. See [Recording, playback and debugging](devtools.md).

## Replacing the mapper

`createBinding().update({ mapPoint })` treats mapper identity as configuration. Reuse the same function for callback-only updates. Replacing the mapper drops active contacts and pending timers while keeping the public handlers stable.

## Integration and upgrades

For a custom adapter, install `@one-touch/bindings` directly. Keep the controller across renders and call `dispose()` on unmount.

[Release checks and compatibility](../develop/release.md)

## Stable settings

Bindings compare plain plugin options by their first-level fields using `Object.is`. For an explicit tap registration, bindings also compare `options.tap.doubleTap.interval` and `distance` by value. Replace other nested objects and arrays with new references to apply changes.

Changing callbacks, reordering option fields or creating a new array with the same plugin instances in the same order preserves contacts and timers. Replacing `mapPoint`, a plugin instance or a threshold silently reinstalls the manager. Plugin order and rule order matter. Switching browser targets silently resets the old binding. Call `gesture.cancel()` before detaching if the UI needs a rollback callback.

## Failed manager updates {#failed-updates}

Both `createBinding` and `createPluginBinding` keep the last successful installation while `controller.update(options)` prepares a replacement. If registration, `resolveOptions`, `setup`, restoring enablement or attaching the replacement to the element fails, the controller releases the new resources and rethrows the original error. The current element, callbacks, extensions and subscriptions stay in use.

For example, a long press starts at 0 ms with a 300 ms delay. If an update fails at 200 ms, the original listener still fires once at 300 ms while the contact remains eligible. The timer keeps its original deadline.

Call `update` again to retry, even with the same settings. A failed first installation leaves the controller unmounted. A successful replacement ends the old session and restores active subscriptions, including pending `once` listeners. If cleanup of the previous manager throws, the new manager remains active and the cleanup error reaches the caller. Unmount still releases the active manager.

## Selecting recognizers

Use `createPluginBinding<typeof plugins>()` with `PluginGestureOptions<typeof plugins>` for a custom adapter. Every update must supply the tuple.

```ts
import { createPluginBinding } from '@one-touch/bindings'
import { createTap } from '@one-touch/recognizers'

const plugins = [createTap()] as const
const controller = createPluginBinding<typeof plugins>()
controller.update({ plugins, onTap: event => console.log(event.center) })
controller.binding.ref(document.body)
controller.dispose()
```

Reusing plugin instances preserves active contacts across callback updates. Replacing or reordering plugins rebuilds the manager and clears timers. Duplicate names fail at installation. Each mount owns its own state.

## Browser input policy

`pointerTypes` filters devices on press, e.g. `['touch', 'pen']`. Omit for all devices or pass an empty array to disable contact input. Touch Events count as `touch`. `preventClick: true` requires a manager with `pan` and intercepts the next pointer click in capture after `panEnd`. A new press clears the guard. Keyboard clicks remain available. `preventContextMenu: true` prevents the default menu on the surface. Both flags default to false. Pass `signal` to detach with `AbortController.abort()`. An already aborted signal skips installation.

Pass browser options at the top level. Policy changes rebind the element. Equivalent device lists preserve the current session.

## Input filtering and boundary cancellation

`buttons` accepts a mouse button mask from 0 to 31. Primary is 1 (default), secondary 2, middle 4, back 8 and forward 16. Use 3 for either primary or secondary, or 0 to exclude mice. Use `preventContextMenu: true` for secondary-button drags to keep the browser menu from interrupting them. A move with no allowed button held cancels the session.

Replacing an `ignore` predicate preserves active contacts. The new predicate applies on the next press. If validation or listener registration fails during a browser policy update, the previous binding, callbacks and active gesture remain in effect.

`ignore` accepts a CSS selector such as `'button, input'` or a predicate receiving the native event. It skips presses on matching descendants and their children or when the predicate returns `true`. The check runs once per press. Later moves, releases and cancellations from ignored contacts are skipped. `cancelOnLeave` defaults to false. Enable it to cancel the entire session, including pending holds, when a tracked contact moves or lifts outside the target's `getBoundingClientRect()`. Edges are inclusive. The check uses client coordinates before mapping.

## Plugin registration order

Explicit bindings read plugin settings from `options[name]`. Browser policies stay at the top level. For example, `buttons: 1` filters pointer input while `options.buttons` configures a plugin named `buttons`. Equivalent settings and callback changes preserve active gestures.

Use `options.tap.doubleTap` in explicit bindings and the top-level `doubleTap` shortcut in preset bindings. Both use `gesture.updateOptions({ tap: { doubleTap: { interval: 200 } } })` for updates.

The default preset takes built-in settings such as `pan` at the top level. Only additional plugins belong in `options`, for example `{ plugins: [edge], pan: { threshold: 8 }, options: { edge: { width: 32 } } }`.

Select built-ins with `only: ['pan', 'tap']`. Omit `only` for all nine or pass `[]` for just the appended plugins. Select `tap` for single and double taps. Array order does not change dispatch order. An equivalent set of names preserves active contacts and timers, including when switching between an omitted `only` and all nine names. Adding or removing a name rebuilds the manager. Use an inline array or `as const` for precise event and option types.

`createBinding` checks `plugins` after the selected built-ins. Refer to these providers by name, such as `requires: ['tap']`. `createPluginBinding` checks only the supplied tuple. Required providers and any installed optional providers must precede their consumers. Pass an inline tuple or preserve it with `as const`. TypeScript checks event names and generated callbacks across the tuple, including any preset plugins. The manager checks dynamic arrays and object identity before setup.

Use `controller.binding.gesture` to access the session. Registered plugins determine the event names and payloads for `subscribe(name, listener)` and `once(name, listener)`. Both return an unsubscribe function. Access typed extensions by plugin name, for example `controller.binding.gesture.extensions.tap?.hasPendingTap()` with the preset. For explicit annotations use `GestureBinding<TRaw, typeof plugins>` with the preset and `GestureBinding<TRaw, typeof plugins, false>` for the supplied tuple alone.

Call `getPlugins()`, `getDependencyGraph()` and `getPluginOptions(name)` on `controller.binding.gesture` to inspect the current manager. They return `undefined` before mount and after disposal. A failed replacement keeps the previous snapshots available. [Query example](../develop/plugin-api.md#binding-inspection)

Subscriptions can start before mount and survive manager replacement. `once` removes its listener before the first call. Unmount clears subscriptions. Extension entries are `undefined` before mount, while their plugin is absent and after unmount. Read them again after a successful rebuild. If plugin installation fails, the binding rethrows the original error. While the component stays mounted, the previous manager retains its contacts, callbacks, subscriptions and timer deadlines.

Call `gesture.disable(name)` or `gesture.enable(name)` for one plugin. Call `gesture.disable()` to cancel the current session and clear pending tasks. After `gesture.enable()`, input starts with a new press. Replacing the manager preserves each plugin’s enabled state. After mount, call `gesture.updateOptions(patch)` with registered option keys, for example `gesture.updateOptions({ pan: { threshold: 8 } })` with the preset. Changed settings cancel the gesture and reinstall plugins while retaining subscriptions. Patches affect only the current manager and are ignored before mount. Keep persistent changes in framework options.
