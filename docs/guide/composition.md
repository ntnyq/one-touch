# Gesture composition

Use `createManager` to register a drag and a swipe, then give the swipe priority with `createExclusiveRule`. This lets a fast swipe turn the page while other drags commit a displacement on release.

```ts
import { createManager, createExclusiveRule } from 'one-touch/manager'
import { createPan, createSwipe } from 'one-touch/recognizers'

const manager = createManager({
  plugins: [createPan(), createSwipe()],
  pan: { threshold: 8 },
  swipe: { distance: 30 },
  rules: [createExclusiveRule('swipe', 'pan')],
})
const stop = manager.subscribe('panEnd', event => console.log(event.movement))
manager.subscribe('swipe', event => console.log(event.velocity))
```

Pass the manager to [bindGesture](../packages/dom.md) or [createTouchHandlers](../packages/miniprogram.md). Call `stop()` to remove this subscription and `manager.destroy()` on unmount. Use `as const` when storing the plugin tuple separately. This manager accepts subscriptions to `panStart`. Subscribing to `tap` produces a type error.

## Choosing a rule

Rules take plugin names. All events from a plugin share one decision. For example, `pan` owns `panStart`, `pan`, `panEnd` and `panCancel`. Each group needs at least two registered plugins with events. A plugin can belong to one group. The manager validates every rule before calling any `setup` hook.

| Rule                                        | Behavior                                                                                                                                                                                                     |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `createSimultaneousRule('pinch', 'rotate')` | Both recognizers use independent thresholds and can emit together. Ungrouped plugins also run in parallel and retain built-in tap suppression.                                                               |
| `createExclusiveRule('swipe', 'pan')`       | Rule order sets priority. Buffer drag events until the swipe succeeds or fails. Discard them on success or deliver them in order on failure.                                                                 |
| `createRaceRule('pan', 'longPress')`        | The first recognizer to emit wins, even without subscribers. Plugin registration order breaks ties within a frame.                                                                                           |
| `createSequenceRule('longPress', 'pan')`    | All stages track from the first frame. A hold unlocks dragging. An early stage emission disqualifies that stage and all later ones for this session. Activated stages can still send updates and end events. |

A swipe is decided on release, so giving it priority delays visual feedback. Use `createRaceRule` for immediate dragging. Decisions last from first contact to final release, including partial lifts. Cancellation clears pending events and timers after active recognizers can emit cancellation events. Calling `reset()` clears state silently and keeps subscriptions.

## Custom recognizers

This recognizer accepts one contact starting within 24 units of the left edge. It calls `fail()` outside that region so dragging can proceed immediately. It emits once after 60 units of rightward movement.

```ts
import { createManager, createExclusiveRule } from 'one-touch/manager'
import { defineRecognizer } from 'one-touch/plugin'
import { createPan } from 'one-touch/recognizers'

declare module 'one-touch/plugin' {
  interface GestureEventMap<TRaw = unknown> {
    edgeDrag: { dx: number }
  }
}

const edge = defineRecognizer({
  name: 'edgeDrag',
  events: ['edgeDrag'],
  setup({ emit, fail }) {
    let start: number | undefined
    return {
      onFrame(frame) {
        if (frame.isFirst) {
          start = frame.isHandoff ? undefined : frame.center.x
          if (start === undefined) fail()
        }
        if (start === undefined) return
        if (start < 0 || start > 24 || frame.points.length !== 1) {
          start = undefined
          fail()
          return
        }
        const dx = frame.center.x - start
        if (frame.type === 'move' && dx >= 60) {
          start = undefined
          emit('edgeDrag', { dx })
        }
      },
      reset() {
        start = undefined
      },
    }
  },
})

const gesture = createManager({
  plugins: [edge, createPan()],
  rules: [createExclusiveRule('edgeDrag', 'pan')],
})
gesture.subscribe('edgeDrag', event => console.log(event.dx))
```

`defineRecognizer` shares the protocol of `definePlugin`. Each manager runs its own `setup`. Use `schedule` for delayed work. Losing a competition cancels tasks and calls `reset`. Competitors keep separate measurement state. See the [plugin API](../develop/plugin-api.md) for declaration merging and the [extension protocol](../develop/plugin-protocol.md) for cleanup and errors.

A handoff starts at a synthetic boundary. On the first frame, reject `isHandoff === true` in custom edge recognizers and call `fail()` to release competitors. Built-in edge swipes require a physical edge press. If `native`, `accepts` or a synchronous callback throws, the router clears all candidates and pending timers before rethrowing the original error. Resume with a fresh press. Cancellation and disabling forward cancellation to the active owner and reset the other candidates once. Destruction silently resets the candidates.
