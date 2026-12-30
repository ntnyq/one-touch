# Plugin API

The root `createGesture(options)` and `createBasicGesture(options)` from `one-touch/recognizers` share the default preset. Existing thresholds, onXxx callbacks and session methods remain available. Select individual gestures with `createManager` from `one-touch/manager`.

## Register built-ins

```ts
import { createManager } from 'one-touch/manager'
import { createPan, createTap } from 'one-touch/recognizers'

const gesture = createManager({
  plugins: [createTap(), createPan()],
  pan: { threshold: 12 },
  onPan(event) {
    console.log(event.velocity)
  },
})
const stop = gesture.subscribe('tap', frame => console.log(frame.center))
stop()
gesture.destroy()
```

The default preset registers `tap`, `longPress`, `pan`, `swipe`, `pinch`, `rotate`, `twoFingerPan`, `transform` and `multiTouch`. Set [gesture options](../guide/api.md) by plugin name. The tap plugin shares release history for `tap`, `singleTap` and `doubleTap`. With the default preset, use `createGesture({ doubleTap: { interval: 300 } })` to set the double-tap interval.

`createDefaultPlugins(options)` returns a readonly tuple. Use `createGesture({ plugins: [edge] })` to append plugins in array order after the preset. Omitting plugins or passing an empty array keeps the nine preset plugins. Register [advanced gestures](../packages/recognizers.md) explicitly. Duplicate registrations and event collisions fail before setup. Pass the resulting manager to bindGesture or createTouchHandlers. Each subscription returns an idempotent unsubscribe function. Destroy the instance on unmount.

## Custom plugin

Augment `one-touch/plugin` in the plugin's own TypeScript module. This example assumes a left edge at x = 0 and detects a single finger moving at least 60 coordinate units to the right. Each instance keeps its own count.

```ts
import { createGesture } from 'one-touch'
import type { GestureFrame } from 'one-touch/core'
import { defineRecognizer } from 'one-touch/plugin'

declare module 'one-touch/plugin' {
  interface GestureEventMap<TRaw = unknown> {
    edgeDrag: { dx: number; frame: GestureFrame<TRaw> }
  }
  interface GestureOptionsMap {
    edge: { width: number }
  }
  interface GestureExtensionMap {
    edge: { count: () => number }
  }
  interface GesturePluginMap {
    edge: 'edgeDrag'
  }
}

const edge = defineRecognizer({
  name: 'edge',
  events: ['edgeDrag'],
  setup({ emit, options }) {
    let count = 0
    let startX: number | undefined
    return {
      extension: { count: () => count },
      reset() {
        startX = undefined
      },
      onFrame(frame) {
        if (frame.isFirst) {
          startX =
            !frame.isHandoff
            && frame.center.x >= 0
            && frame.center.x <= (options?.width ?? 24)
              ? frame.center.x
              : undefined
        }
        if (frame.points.length !== 1) startX = undefined
        if (startX === undefined || frame.type !== 'move') return
        const dx = frame.center.x - startX
        if (dx >= 60) {
          startX = undefined
          count++
          emit('edgeDrag', { dx, frame })
        }
      },
    }
  },
})

const gesture = createGesture({
  plugins: [edge],
  edge: { width: 32 },
  pan: { threshold: 12 },
  onTap(frame) {
    console.log(frame.center)
  },
  onEdgeDrag(event) {
    console.log(event.dx)
  },
})
gesture.subscribe('edgeDrag', event =>
  console.log(event.dx, gesture.extensions.edge.count()),
)
```

## Type boundaries

- `GestureEventMap<TRaw>` declares payloads. Optionally constrain the event names allowed for a plugin with `GesturePluginMap`. Each plugin may emit only the keys listed in its events array.
- Key `GestureOptionsMap` and `GestureExtensionMap` by plugin name. For a plugin named `edge` emitting `edgeDrag`, use `edge: { width: 32 }` and `onEdgeDrag`. The plugin reads its own settings through `setup({ options })`. Declaring an extension requires setup to return it.
- Declaration merging applies across a compilation. For each manager, the plugin tuple determines which events `subscribe()` accepts, which `onXxx` callbacks and top-level options are available, and the shape of `extensions`. The example accepts both tap and edgeDrag. Removing edge makes onEdgeDrag, the edge field and extensions.edge invalid. Use `as const` for separately stored tuples. Dynamic arrays describe possible registrations.
- Annotate `onInput(frame: GestureFrame<MyEvent>)` to infer the native event and plugin tuple together. For explicit type arguments, declare `const plugins = [edge] as const` and call `createGesture<MyEvent, typeof plugins>({ plugins })`. Plugins process generic frames and must narrow platform fields before use.
- `definePlugin` and `defineRecognizer` share an implementation. Observers declare `events: []`. See the [extension protocol](plugin-protocol.md) for lifecycle, conflict resolution and version checks.

## Configuration precedence

In `createGesture`, `createManager` and framework bindings, configure each registered plugin by name at the top level. For example, pass `edge: { width: 32 }` after registering `edge`. Omitting the field uses the factory configuration. Supplying it replaces the entire factory configuration.

Avoid naming plugins `plugins`, `rules`, `onInput`, `mapPoint`, `clock`, `trace`, `touchAction` or `doubleTap`. These fields keep their existing meanings. Plugins with those names can still use factory settings. The manager rejects names that conflict with registered event callbacks before setup.
