# @one-touch/react

English · [简体中文](README.zh-CN.md)

Install `one-touch` in a React 18 or 19 project and import from `one-touch/react`. You can also install and import `@one-touch/react` directly.

## Exports

Import these names from `@one-touch/react` or `one-touch/react`.

- **Functions** `useGesture`, `usePluginGesture`
- **Types** `UseGestureOptions`, `PluginGestureOptions`, `GestureBinding`

`useGesture` accepts `UseGestureOptions` and returns a `GestureBinding` with `ref`, `handlers` and `gesture`.

## Browser elements

Call `useGesture(options?)` at the top level of a function component and pass its `ref` to one element. This component updates its horizontal position during a drag.

```tsx
import { useGesture } from '@one-touch/react'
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
- Changing thresholds or [composition rules](https://one-touch.ntnyq.dev/guide/composition) recreates the session. Custom plugins are compared by identity. Define them outside the component or use `useMemo` to recreate them when configuration changes.
- Replacing the element detaches the old listeners and restores its style. Unmounting clears timers, listeners and plugin state. A Strict Mode remount creates a fresh session. Server rendering skips plugin setup.
- Use the [session controls](https://one-touch.ntnyq.dev/packages/core) on `gesture`. Call `gesture.cancel()` when hiding a page. Use `disable()` and `enable()` to pause and resume input.

## Taro React

Use `useGesture<ITouchEvent>(options)` to preserve the native event type. Attach the four callbacks in `handlers` as shown in the [Taro React example](https://one-touch.ntnyq.dev/packages/miniprogram#taro-react). Use either the browser `ref` or the touch callbacks on each surface to avoid duplicate events.

Keep a recorder across renders with `useState(createRecorder)`. Pass `onInput: recorder.onInput` to `useGesture`. See [Recording, playback and debugging](https://one-touch.ntnyq.dev/packages/devtools).

## Mapper identity across renders

Keep `useGesture({ mapPoint })` stable across renders by memoizing the mapper with `useMemo` or defining it outside the component. Replacing the function starts a new session, even when the formula is unchanged.

## Integration and upgrades

Use React 18 or 19 as a peer and match `@types/react` to its major version in TypeScript projects. Import the hook from `one-touch/react` or `@one-touch/react`.

[Release checks and compatibility](https://one-touch.ntnyq.dev/develop/release)

## Stable settings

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

Reusing plugin instances preserves active contacts across callback updates. Replacing or reordering plugins rebuilds the manager and clears timers. Duplicate names fail at installation. Each mount owns its own state. For typed `extensions`, own a manager directly with `createManager`.
