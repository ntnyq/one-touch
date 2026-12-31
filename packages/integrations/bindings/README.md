# @one-touch/bindings

English · [简体中文](README.zh-CN.md)

Framework adapters share this package. [Vue](https://one-touch.ntnyq.dev/packages/vue) and [React](https://one-touch.ntnyq.dev/packages/react) manage the binding lifecycle for you. Install `@one-touch/bindings` directly when building an adapter for another framework.

## Exports

- **Functions** `createBinding`, `createPluginBinding`
- **Types** `GestureBinding`, `UseGestureOptions`, `PluginGestureOptions`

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

Bindings forward `clock` and `trace`. Replacing a trace callback preserves the session. Changing clock identity or toggling tracing recreates the manager. See [Recording, playback and debugging](https://one-touch.ntnyq.dev/packages/devtools).

## Replacing the mapper

`createBinding().update({ mapPoint })` treats mapper identity as configuration. Reuse the same function for callback-only updates. Replacing the mapper drops active contacts and pending timers while keeping the public handlers stable.

## Integration and upgrades

For a custom adapter, install `@one-touch/bindings` directly. Keep the controller across renders and call `dispose()` on unmount.

[Release checks and compatibility](https://one-touch.ntnyq.dev/develop/release)

## Stable settings

Changing callbacks, reordering option fields or creating a new array with the same plugin instances in the same order preserves contacts and timers. Replacing `mapPoint`, a plugin instance or a threshold silently reinstalls the manager. Plugin order and rule order matter. Switching browser targets silently resets the old binding. Call `gesture.cancel()` before detaching if the UI needs a rollback callback.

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

Reusing plugin instances preserves active contacts across callback updates. Replacing or reordering plugins rebuilds the manager and clears timers. Duplicate names fail at installation. Each mount owns its own state. For typed `extensions`, own a manager directly with `createManager`.
