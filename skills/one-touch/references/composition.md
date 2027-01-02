# Combining recognizers

Append optional recognizers to the preset with `createGesture({ plugins: [createLongPressPan()], options: { longPressPan: { delay: 350 } } })`. Import factories from `one-touch/recognizers`. Other choices include `createEdgeSwipe`, `createMultiTap`, `createTwoFingerTap`, `createMultiFingerTap`, `createMultiFingerLongPress`, `createMultiFingerPan`, `createMultiFingerSwipe`, `createDoubleTapPan` and `createPressRepeat`. Keep configuration at the top level under the registered name.

Use `onLongPress` for a single action at the delay. For hold-to-preview, register `createLongPressPan()` and handle `onLongPressPanStart`, `onLongPressPanEnd` and `onLongPressPanCancel`. An early release emits none of these phases. Call `gesture.cancel()` on interruption while mounted. Reset and destruction are silent.

For a minimal set, register only the required plugins. Keep separately declared plugin tuples `as const` for event inference.

```ts
import { createManager, createExclusiveRule } from 'one-touch/manager'
import { createPan, createSwipe } from 'one-touch/recognizers'

const gesture = createManager({
  plugins: [createPan(), createSwipe()],
  rules: [createExclusiveRule('swipe', 'pan')],
  onSwipe: event => console.log(event.velocity),
  onPanEnd: event => console.log(event.movement),
})
```

Bind the manager once and destroy it on disposal. Rules operate on plugin names (`pan` includes start, update, end and cancel). Use at least two registered event-producing plugins per group. A plugin can join one group. A winning tap can still emit `singleTap` while a later drag wins its own round. Cancel or reset the manager to clear pending confirmations.

| Rule from `one-touch/manager`               | Behavior                                                                                                                             |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `createExclusiveRule('swipe', 'pan')`       | Buffer pan until swipe fails or discard pan on swipe success. This delays drag feedback until release.                               |
| `createRaceRule('pan', 'longPress')`        | First emission wins even without subscribers. Registration order breaks same-frame ties.                                             |
| `createSequenceRule('longPress', 'pan')`    | Both track from the start. Early pan emission disqualifies it. Use a dedicated long-press pan for a fresh drag origin after holding. |
| `createSimultaneousRule('pinch', 'rotate')` | Both thresholds apply independently. Ungrouped plugins also run concurrently with built-in suppression.                              |

## Nested surfaces

Use `createNestedGesture([{ gesture: child, accepts }, { gesture: parent }], { native })` from `one-touch/manager`. Bind only the router. In `accepts(frame, delta)` reject outward movement at an edge with `false`. A signed point consumes part of the move. Each component must lie between zero and that axis's signed delta. Keep committed child motion on handoff.

For native scroll reserve the axis with CSS touch-action before input and use the `native` predicate to yield. For manual scrolling use `touchAction: 'none'` and `accepts: (_, delta) => consumeScroll(list, delta, 'y')` with `consumeScroll` from `one-touch/dom`. This expects synchronous nonnegative scroll offsets. On unmount unbind, destroy the router and destroy both managers.

Use `createNestedGesture(candidates, { reselectOnDirectionChange: true })` to reconsider higher priorities on reversal or a dominant axis change. Add `native` to the same object to reserve scrolling for the host. The default is one-way handoff. A parent stays active if higher priorities decline. Native reservation lasts until release. A synthetic start marks `isHandoff` to suppress taps, holds and edge swipes. Reset attempts every candidate before rethrowing the first cleanup error.

Pass the original delta to each scroller. A late parent starts with its own current offset on each press. Stationary moves retain fractional pixels. Outside the router send a zero vector only at press start.

```ts
import { createGesture } from 'one-touch'
import type { Point } from 'one-touch'
import { consumeScroll } from 'one-touch/dom'
import { createNestedGesture } from 'one-touch/manager'

export function scrollChain(inner: HTMLElement, outer: HTMLElement) {
  const candidates = [inner, outer].map(element => ({
    gesture: createGesture(),
    accepts: (_: unknown, delta: Point) => consumeScroll(element, delta, 'y'),
  }))
  const router = createNestedGesture(candidates, {
    reselectOnDirectionChange: true,
  })
  return { router, candidates }
}
```

If a predicate or synchronous listener throws, the router resets all candidates and rethrows the original error. For manual input, catch the error around `router.feed(input)`, report it and wait for the next physical start. Test recovery by returning twice the supplied movement once, advancing the clock past the hold deadline and starting a new press. No previous hold should fire.
