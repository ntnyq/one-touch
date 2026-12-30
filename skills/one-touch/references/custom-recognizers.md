# Custom recognizers

## Recognize a drag from the left edge

This TypeScript example uses only `one-touch`. For synthetic starts (`isHandoff === true`), clear the origin and call `fail()` so lower-priority gestures can proceed. Start one contact within 24 units of the left edge. Emit `edgeDrag` once when the finger moves at least 60 units to the right. The input below logs `60` once, even though the second move travels farther.

```ts
import type { GestureFrame } from 'one-touch'
import { createManager } from 'one-touch/manager'
import { defineRecognizer } from 'one-touch/plugin'

declare module 'one-touch/plugin' {
  interface GestureEventMap<TRaw = unknown> {
    edgeDrag: { dx: number; frame: GestureFrame<TRaw> }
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
          if (frame.isHandoff === true) {
            start = undefined
            fail()
            return
          }
          start = frame.center.x
        }

        if (start === undefined) {
          return
        }

        if (
          start < 0
          || start > 24
          || frame.points.length !== 1
          || frame.isLast
        ) {
          start = undefined
          fail()

          return
        }

        const dx = frame.center.x - start

        if (frame.type === 'move' && dx >= 60) {
          start = undefined
          emit('edgeDrag', {
            dx,
            frame,
          })
        }
      },
      reset() {
        start = undefined
      },
    }
  },
})

const gesture = createManager({ plugins: [edge] })
const unsubscribe = gesture.subscribe('edgeDrag', ({ dx }) => console.log(dx))

try {
  const positions = [12, 72, 90]
  for (const [index, x] of positions.entries()) {
    const points = [{ id: 1, x, y: 20 }]
    gesture.feed({
      type: index === 0 ? 'start' : 'move',
      timeStamp: index * 16,
      points,
      changedPoints: points,
    })
  }
  gesture.feed({
    type: 'end',
    timeStamp: 48,
    points: [],
    changedPoints: [{ id: 1, x: 90, y: 20 }],
  })
} finally {
  unsubscribe()
  gesture.destroy()
}
```

Clearing `start` before emitting prevents duplicate events. Change the positions to `[40, 100, 120]` to verify that starting outside the edge produces no event.

## Give the edge gesture priority over pan

Use [createEdgeManager](../examples/customRecognizer.ts) when a rightward edge drag should take priority over ordinary pan. Its two callbacks handle navigation and cumulative horizontal displacement. Attach the returned manager with `bindGesture` or `createTouchHandlers` and destroy it on teardown. The example assumes the left edge is x = 0. Map client coordinates first for an inset surface.

## Implementation notes

1. Import `defineRecognizer` and augment `GestureEventMap<TRaw = unknown>` in the same public plugin module. Use `one-touch/plugin` with the aggregate package or `@one-touch/plugin` throughout a standalone integration. Use unique event names. For options, instance methods or a different plugin name also declare the matching `GestureOptionsMap`, `GestureExtensionMap` or `GesturePluginMap` entries.
2. Keep mutable state inside `setup` so separate managers never share contacts. Initialize per-session state on `frame.isFirst`. Use `getShared(initializer)` for deliberately shared measurements. Match the manager's plugin protocol (currently `PLUGIN_PROTOCOL = 1`).
3. Call `fail(reason)` as soon as a candidate becomes impossible to release buffered competitors. Use `emit` for recognized payloads. Check `isEventNeeded(name)` before optional timer work. Use context `schedule` so cancellation and competition can stop pending tasks.
4. Clear pending state in `reset`. Reacquire instance extensions after settings changes. For listener-only plugins use `definePlugin` with an empty event list.

With the combined manager, the same start at x = 40 should yield ordinary pan. Cancel midway and repeat with a second manager to check isolation.
