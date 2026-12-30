# @one-touch/plugin

English · [简体中文](README.zh-CN.md) · [Documentation](https://one-touch.ntnyq.dev/packages/plugin)

```sh
pnpm add @one-touch/manager @one-touch/recognizers @one-touch/plugin
```

Reuse plugin definitions in the `plugins` option of [Vue](https://one-touch.ntnyq.dev/packages/vue) or [React](https://one-touch.ntnyq.dev/packages/react) `useGesture`. Each mount runs its own `setup`. Server rendering skips setup.

## Exports

Import these names from `@one-touch/plugin` or `one-touch/plugin`.

- **Functions** `definePlugin`, `defineRecognizer`
- **Constants** `PLUGIN_PROTOCOL`
- **Types** `AdvancedOptions`, `Edge`, `BuiltinOptions`, `EventName`, `GestureEventMap`, `GestureExtensionMap`, `GestureOptionsMap`, `GesturePlugin`, `GesturePluginMap`, `MotionEvent`, `PinchEvent`, `PluginContext`, `PluginDefinition`, `PluginHooks`, `RotateEvent`, `TransformEvent`, `TwoFingerPanEvent`

Only `@one-touch/plugin` exports the following members.

- **Constants** `CALLBACK_PREFIX`, `POINTER_COUNT`, `EDGE`, `AXIS`, `DIRECTION`
- **Types** `CallbackName`, `GestureCallbacks`

`defineRecognizer` is an alias for `definePlugin`. Both accept a `PluginDefinition` and return a `GesturePlugin` with `PLUGIN_PROTOCOL` set to 1. `CALLBACK_PREFIX` is `'on'`. `POINTER_COUNT.single` is 1 and `POINTER_COUNT.pair` is 2. `CallbackName<'tap'>` resolves to `'onTap'`, and `GestureCallbacks<Events>` maps event payloads to optional callbacks.

## Example

Declare the configuration type under the plugin name in `GestureOptionsMap`. After registration, configure both `frameLogger` and `pan` at the top level. The observer reads its own log prefix through `setup({ options })`.

```ts
import { createManager } from '@one-touch/manager'
import { definePlugin } from '@one-touch/plugin'
import { createPan } from '@one-touch/recognizers'

declare module '@one-touch/plugin' {
  interface GestureOptionsMap {
    frameLogger: { prefix: string }
  }
}

const frameLogger = definePlugin({
  name: 'frameLogger',
  events: [],
  setup({ options }) {
    return {
      onFrame(frame) {
        console.log(options?.prefix ?? 'input', frame.type, frame.timeStamp)
      },
    }
  },
})

const manager = createManager({
  plugins: [frameLogger, createPan()],
  frameLogger: { prefix: 'canvas' },
  pan: { threshold: 12 },
})
```

## Recognizer context

`setup(context)` receives a `PluginContext` and returns `PluginHooks`. Implement `onFrame` for accepted input, `reset` to clear session state and `destroy` to release resources. The latter two hooks are optional.

Keep instance state in `setup`. Call `isEventNeeded(name)` to check for subscribers or participation in a competition. Use `emit` for declared events and `schedule` for delayed work. Its cancellation function is idempotent. Call `fail()` before activation to withdraw from the current competition. The `getShared` cache keys values by initializer identity. Explicitly grouped recognizers each have their own cache.

See the [plugin API](https://one-touch.ntnyq.dev/develop/plugin-api) for custom events and instance methods. The [composition guide](https://one-touch.ntnyq.dev/guide/composition) shows how to make edge drags and regular drags mutually exclusive, with priority given to edge drags.

Use `schedule` for replayable timers. Call `fail(reason?)` before activation to explain a withdrawal. Keep private data out of the reason. See [Recording, playback and debugging](https://one-touch.ntnyq.dev/packages/devtools).

`AdvancedOptions` maps optional plugin names to settings. `Edge` derives from the four values of the standalone package constant `EDGE`.

## Matching across sessions

`multiTap` and `doubleTapPan` set `shouldPreserveOnRelease: true` in the `PluginHooks` returned by `setup`. When normal release ends a competition without an emission from the plugin, the manager cancels its tasks and preserves its tap history. The default is `false`. Explicit failure, elimination by another recognizer, cancellation and reset clear the history.

## Frame and host coordinates

Read `frame.center` and the contact lists in the coordinate system selected by the manager. A host event in `frame.rawEvent` retains its original units. Avoid the reserved plugin option name `mapPoint`.

## Integration and upgrades

Keep the plugin and manager packages on the same release. `PLUGIN_PROTOCOL` identifies the runtime protocol independently of the npm package version.

[Release checks and compatibility](https://one-touch.ntnyq.dev/develop/release)

## Pan intent and velocity

Only `@one-touch/plugin` exports `AXIS` (auto, x, y) and `DIRECTION` (none, left, right, up, down). Values match their keys.

`pan.axis` accepts `'auto'` (default), `'x'` or `'y'`. At `axisThreshold`, the larger absolute displacement determines the initial axis. Ties favor x. The default of 0 defers the decision to `threshold` (default 8). An initial mismatch withdraws pan for the session. Both thresholds must be met before `panStart`.

`transform.shouldPreserveMotion` defaults to `true` and retains accumulated motion across contact changes. Set it to `false` to restart the transform when contacts change.

Pan events carry `isIntentional: true` and the first decision as `initialDirection`. In auto mode, `axis` follows total displacement. A specified axis or `shouldLockAxis: true` fixes the axis and restricts `direction` to that component of the frame delta. `shouldLockAxis` defaults to `false`. Both components of `movement` and `delta` remain available. The platform controls native scrolling.

`MotionEvent.velocity` and swipe recognition still use average velocity. `instantaneousVelocity` measures the frame delta per millisecond and `speed` is its magnitude. `direction` reports `left`, `right`, `up`, `down` or `none` at rest. `releaseVelocity` smooths each component by elapsed time and resets it on reversal. Two consecutive samples at the same position at least 60 ms apart clear momentum. Equal timestamps give zero instantaneous velocity and retain the last release estimate.

## Contact events

The built-in `GestureEventMap` maps `multiTouchStart` and `multiTouchEnd` to the current GestureFrame. The corresponding callbacks are `onMultiTouchStart` and `onMultiTouchEnd`.
