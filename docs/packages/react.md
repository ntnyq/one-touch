# React Hook

Install `one-touch` in a React 18 or 19 project and import from `one-touch/react`. You can also install and import `@one-touch/react` directly.

## Exports

Import these names from `@one-touch/react` or `one-touch/react`.

- **Functions** [`useGesture`](../api/react.md#use-gesture), [`usePluginGesture`](../api/react.md#use-plugin-gesture)
- **Types** [`UseGestureOptions`](../api/bindings.md#use-gesture-options), [`PluginGestureOptions`](../api/bindings.md#plugin-gesture-options), [`GestureBinding`](../api/bindings.md#gesture-binding)

`useGesture` accepts `UseGestureOptions` and returns a `GestureBinding` with `ref`, `handlers` and `gesture`.

## Browser elements

Call `useGesture(options?)` at the top level of a function component and pass its `ref` to one element. This component updates its horizontal position during a drag.

```tsx
import { useGesture } from 'one-touch/react'
import { useRef, useState } from 'react'

export function Surface() {
  const committed = useRef(0)
  const [x, setX] = useState(0)
  const { ref } = useGesture({
    touchAction: 'pan-y',
    pan: { threshold: 6 },
    onPan: ({ movement }) => setX(committed.current + movement.x),
    onPanEnd({ movement }) {
      committed.current += movement.x
      setX(committed.current)
    },
    onPanCancel: () => setX(committed.current),
  })
  return <div ref={ref}>X = {x}</div>
}
```

## Rerenders and unmounting

- The `ref`, `handlers` and `gesture` references remain stable. Callbacks update after commit. Active drags and pending single taps use the latest callbacks.
- Changing thresholds or [composition rules](../guide/composition.md) recreates the session. Custom plugins are compared by identity. Define them outside the component or use `useMemo` to recreate them when configuration changes.
- Replacing the element detaches the old listeners and restores its style. Unmounting clears timers, listeners and plugin state. A Strict Mode remount creates a fresh session. Server rendering skips plugin setup.
- Use the [session controls](core.md) on `gesture`. Call `gesture.cancel()` when hiding a page. Use `disable()` and `enable()` to pause and resume input.

## Taro React

Use `useGesture<ITouchEvent>(options)` to preserve the native event type. Attach the four callbacks in `handlers` as shown in the [Taro React example](miniprogram.md#taro-react). Use one input source per surface to avoid duplicate events.

Keep a recorder across renders with `useState(createRecorder)`. Pass `onInput: recorder.onInput` to `useGesture`. See [Recording, playback and debugging](devtools.md).

## Mapper identity across renders

Keep `useGesture({ mapPoint })` stable across renders by memoizing the mapper with `useMemo` or defining it outside the component. Replacing the function starts a new session, even when the formula is unchanged.

## Integration and upgrades

Use React 18 or 19 as a peer and match `@types/react` to its major version in TypeScript projects. Import the hook from `one-touch/react` or `@one-touch/react`.

[Release checks and compatibility](../develop/release.md)

## Stable settings

Bindings compare plain plugin options by their first-level fields using `Object.is`. For an explicit tap registration, bindings also compare `options.tap.doubleTap.interval` and `distance` by value. Replace other nested objects and arrays with new references to apply changes.

Changing callbacks, reordering option fields or creating a new array with the same plugin instances in the same order preserves contacts and timers. Replacing `mapPoint`, a plugin instance or a threshold silently reinstalls the manager. Plugin order and rule order matter. Switching browser targets silently resets the old binding. Call `gesture.cancel()` before detaching if the UI needs a rollback callback.

Keep the coordinate system and extra recognizers stable during state updates.

```tsx
import type { Point } from 'one-touch'
import { useGesture } from 'one-touch/react'
import { createEdgeSwipe } from 'one-touch/recognizers'
import { useCallback, useMemo } from 'react'

export function useRow(left: number) {
  const mapPoint = useCallback(
    ({ x, y }: Point) => ({ x: x - left, y }),
    [left],
  )
  const plugins = useMemo(() => [createEdgeSwipe()] as const, [])
  return useGesture({ mapPoint, plugins })
}
```

## Selecting recognizers

React and Vue expose `usePluginGesture` alongside `useGesture`. Pass a stable `plugins` tuple to install exactly those recognizers. `PluginGestureOptions` infers callbacks and rule names from the tuple. Tap alone accepts a 9 px move by default. Adding Pan can suppress the same tap.

```ts
import { usePluginGesture } from 'one-touch/react'
import { createTap } from 'one-touch/recognizers'

const plugins = [createTap()] as const

export function useTapSurface() {
  return usePluginGesture({
    plugins,
    onTap: event => console.log(event.center),
  })
}
```

Reusing plugin instances preserves active contacts across callback updates. Replacing or reordering plugins rebuilds the manager and clears timers. Duplicate names fail at installation. Each mount owns its own state.

## Browser input policy

`pointerTypes` filters devices on press, e.g. `['touch', 'pen']`. Omit for all devices or pass an empty array to disable contact input. Touch Events count as `touch`. `preventClick: true` requires a manager with `pan` and intercepts the next pointer click in capture after `panEnd`. A new press clears the guard. Keyboard clicks remain available. `preventContextMenu: true` prevents the default menu on the surface. Both flags default to false. Pass `signal` to detach with `AbortController.abort()`. An already aborted signal skips installation.

Pass browser options at the top level. Policy changes rebind the element. Equivalent device lists preserve the current session.

## Input filtering and boundary cancellation

`buttons` accepts a mouse button mask from 0 to 31. Primary is 1 (default), secondary 2, middle 4, back 8 and forward 16. Use 3 for either primary or secondary, or 0 to exclude mice. Use `preventContextMenu: true` for secondary-button drags to keep the browser menu from interrupting them. A move with no allowed button held cancels the session.

`ignore` accepts a CSS selector such as `'button, input'` or a predicate receiving the native event. It skips presses on matching descendants and their children or when the predicate returns `true`. The check runs once per press. Later moves, releases and cancellations from ignored contacts are skipped. `cancelOnLeave` defaults to false. Enable it to cancel the entire session, including pending holds, when a tracked contact moves or lifts outside the target's `getBoundingClientRect()`. Edges are inclusive. The check uses client coordinates before mapping.

## Plugin registration order

Explicit bindings read plugin settings from `options[name]`. Browser policies stay at the top level. For example, `buttons: 1` filters pointer input while `options.buttons` configures a plugin named `buttons`. Equivalent settings and callback changes preserve active gestures.

The default preset takes built-in settings such as `pan` at the top level. Only additional plugins belong in `options`, for example `{ plugins: [edge], pan: { threshold: 8 }, options: { edge: { width: 32 } } }`.

Select built-ins with `only: ['pan', 'tap']`. Omit `only` for all nine or pass `[]` for just the appended plugins. Select `tap` for single and double taps. Array order does not change dispatch order. An equivalent set of names preserves active contacts and timers. Adding or removing a name rebuilds the manager. Use an inline array or `as const` for precise event and option types.

`useGesture` checks `plugins` after the selected built-ins. Refer to these providers by name, such as `requires: ['tap']`. `usePluginGesture` checks only the supplied tuple. Required providers and any installed optional providers must precede their consumers. Pass an inline tuple or preserve it with `as const`. TypeScript checks event names and generated callbacks across the tuple, including any preset plugins. The manager checks dynamic arrays and object identity before setup.

Use `binding.gesture` to access the session. Registered plugins determine the event names and payloads for `subscribe(name, listener)` and `once(name, listener)`. Both return an unsubscribe function. Access typed extensions by plugin name, for example `binding.gesture.extensions.tap?.hasPendingTap()` with the preset. For explicit annotations use `GestureBinding<TRaw, typeof plugins>` with the preset and `GestureBinding<TRaw, typeof plugins, false>` for the supplied tuple alone.

Call `getPlugins()`, `getDependencyGraph()` and `getPluginOptions(name)` on `binding.gesture` to inspect the current manager. They return `undefined` before mount and after disposal. A failed replacement keeps the previous snapshots available. [Query example](../develop/plugin-api.md#binding-inspection)

Subscriptions can start before mount and survive manager replacement. `once` removes its listener before the first call. Unmount clears subscriptions. Extension entries are `undefined` before mount, while their plugin is absent and after unmount. Read them again after a successful rebuild. If plugin installation fails, the binding rethrows the original error. While the component stays mounted, the previous manager retains its contacts, callbacks, subscriptions and timer deadlines.

Call `gesture.disable(name)` or `gesture.enable(name)` for one plugin. Call `gesture.disable()` to cancel the current session and clear pending tasks. After `gesture.enable()`, input starts with a new press. Replacing the manager preserves each plugin’s enabled state. After mount, call `gesture.updateOptions(patch)` with registered option keys, for example `gesture.updateOptions({ pan: { threshold: 8 } })` with the preset. Changed settings cancel the gesture and reinstall plugins while retaining subscriptions. Patches affect only the current manager and are ignored before mount. Keep persistent changes in framework options.
