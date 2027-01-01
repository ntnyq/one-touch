# React

Use React 18 or 19 and matching `@types/react`. Copy [DragSurface](../examples/react.tsx) into a TSX project with the automatic JSX runtime. Render `<DragSurface />`. The example restores the last committed offset on interruption.

Call `useGesture` from `one-touch/react` at component top level. Attach its `ref` to one DOM element. Store the committed offset in a ref and render from cumulative movement. Element replacement detaches old listeners and restores styles. Unmount disposes the session. Strict Mode can mount a fresh session.

Callback changes take effect after commit. Threshold and rule changes restart the session. Keep plugins and `mapPoint` stable with module scope or `useMemo`. For recording, create one recorder with `useState(createRecorder)` and pass `onInput: recorder.onInput`.

## Distinguish single and double taps

Render `<TapSurface />` in a browser. A matching pair increments only the double-tap counter. A lone tap increments the single-tap counter after the 300 ms window.

```tsx
import { useGesture } from 'one-touch/react'
import { useState } from 'react'

export function TapSurface() {
  const [singles, setSingles] = useState(0)
  const [doubles, setDoubles] = useState(0)
  const { ref } = useGesture({
    touchAction: 'manipulation',
    doubleTap: { interval: 300 },
    onSingleTap: () => setSingles(n => n + 1),
    onDoubleTap: () => setDoubles(n => n + 1),
  })
  return (
    <div ref={ref}>
      Single: {singles} · Double: {doubles}
    </div>
  )
}
```

## Taro React

Use `const { handlers, gesture } = useGesture<ITouchEvent>(options)` with `ITouchEvent` from `@tarojs/components`. On a Taro `View` forward `onTouchStart`, `onTouchMove`, `onTouchEnd` and `onTouchCancel` to the matching methods. If a prop provides `BaseEventOrig`, narrow before forwarding.

```ts
import type { BaseEventOrig, ITouchEvent } from '@tarojs/components'

function isTouch(event: BaseEventOrig): event is ITouchEvent {
  return 'touches' in event && 'changedTouches' in event
}
```

For example use `onTouchStart={event => isTouch(event) && handlers.onTouchStart(event)}`. Register `useDidHide(() => gesture.cancel())` from `@tarojs/taro` in the page. Leave the DOM ref detached.

Changing callbacks, reordering option fields or creating a new array with the same plugin instances in the same order preserves contacts and timers. Replacing `mapPoint`, a plugin instance or a threshold silently reinstalls the manager. Plugin order and rule order matter. A failed plugin installation leaves the previous session and its timer deadlines intact while the component stays mounted. Handle the error through the framework. Unmount still disposes the binding. Switching browser targets silently resets the old binding. Call `gesture.cancel()` before detaching if the UI needs a rollback callback.

Import `usePluginGesture` from `one-touch/react` and `createTap` from `one-touch/recognizers`. Define `const plugins = [createTap()] as const` outside render and call `usePluginGesture({ plugins, onTap: event => console.log(event.center) })`. Tap alone can accept a 9 px move that Pan would suppress. Replacing plugins clears the session.
