<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/manager</h1>

<p align="center">Register recognizers and coordinate competing gestures.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/manager"><img src="https://img.shields.io/npm/v/@one-touch/manager.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/manager"><img src="https://img.shields.io/npm/dy/@one-touch/manager.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/manager">API Reference</a>
</p>

## Installation

```sh
pnpm add @one-touch/manager @one-touch/recognizers
```

The `plugins` tuple supplies local settings to `updateOptions`, payloads to callbacks, `once` and `subscribe`, and instance methods to `extensions`. Import `PluginEvents` from `@one-touch/manager` to look up a payload as `PluginEvents<typeof plugin>['increment']` for a plugin declaring `increment`.

With an explicit `createTap()` registration, set matching limits in `options.tap.doubleTap`. Built-in presets keep the top-level `doubleTap` shortcut. Both accept `updateOptions({ tap: { doubleTap: { distance: 16 } } })` to change the distance while preserving the interval.

With `pointerCancel: 'contact'` on the manager, partial cancellation reaches plugin `onFrame` and manager `onInput`. Only terminal cancellation invokes the plugin’s `onCancel` hook and clears the session.

## Usage

Call `observeNativeBehavior(listener)` for an immediate snapshot of enabled plugins’ restrictions. Any `true` flag reserves that action. The manager recomputes after enablement changes, pause, resume and successful configuration replacements. Call the returned function to unsubscribe. Destruction clears observers.

```ts
import { createManager, createRaceRule } from '@one-touch/manager'
import { createLongPress, createPan } from '@one-touch/recognizers'

export const manager = createManager({
  plugins: [createPan(), createLongPress()],
  rules: [createRaceRule('pan', 'longPress')],
  onPan: event => console.log(event.movement),
  onLongPress: frame => console.log(frame.center),
})
```

The first recognizer to activate wins the race.

Call `manager.disable()` to cancel the current session and clear pending tasks. Plugins cannot schedule tasks while input is disabled, even during reinstallation. If you disabled Pan with `manager.disable('pan')`, it stays disabled after `manager.enable()`. Call `manager.enable('pan')` to restore it.

Use `createNestedGesture(candidates, { native })` to hand a drag from child to parent and reserve native scrolling when the predicate returns true. Call `manager.destroy()` on disposal.

[Composition rules](https://one-touch.ntnyq.dev/guide/composition)

Plugins declaring `defaults` shallow-merge plain objects in increasing precedence order from `defaults` to factory `options`, manager settings and `updateOptions()` patches. Fields set to `undefined` are skipped. Explicit `0` and `false` are preserved. Nested values are replaced as a whole by default. The tap plugin uses `mergeOptions` to merge `tap.doubleTap.interval` and `tap.doubleTap.distance` independently. Without `defaults`, manager settings still replace the entire factory value at creation and subsequent patches shallow-merge plain objects.

When scheduling a host timer, the manager throws `RangeError` for delays above 2,147,483,647 ms. An injected `clock` can support longer finite delays.

## Session filters and input hooks

`enabled` defaults to `true`. Setting it to `false` still runs `setup`. Call `manager.enable(name)` to activate the plugin. Option updates preserve the manager's enabled state. For each enabled plugin the manager checks the optional predicates `enabled(frame, options)` and then `apply(frame, options)` once per session with the first frame and resolved options. A false result skips further checks, withdraws the plugin from competition, cancels pending tasks and resets its state. The next session checks again.

Return an input hook or an extension from `setup`, or subscribe to a dependency. Use `onStart` for the first frame, `onMove` for movement, `onEnd` for the final normal release and `onCancel` for cancellation. The optional `onFrame` runs after the phase hook if dispatch continues and the plugin remains eligible. Additional contacts and partial releases invoke only `onFrame`.

## Plugin cleanup

Call `onDispose` as soon as you acquire a resource. If `setup` throws, the manager releases registered resources from that plugin before unwinding earlier plugins in reverse order. Cleanup continues after errors. The original installation or dispatch error takes precedence over the first cleanup error. A successful `updateOptions()` releases the old installation. Failed setup releases the replacement and keeps the original active.

## Plugin dependencies and subscriptions

Declare required providers in `requires` and optional providers in `optional` on `definePlugin`. Install the same plugin objects before the consumer so TypeScript can infer the result of `getExtension(name)` and the payload of `subscribe(event, listener)`. Custom string references use `GestureExtensionMap` for extensions and `GesturePluginMap` or a matching registered event name for events.

When an optional provider is absent, `getExtension(name)` returns `undefined` and `subscribe(event, listener)` returns an idempotent no-op. Every installed dependency must precede its consumer. For inline `plugins` arrays, `createManager` infers the tuple and checks dependency order, missing requirements, duplicate registrations and event or callback name conflicts. Use `as const` to preserve order in a separate variable. The manager checks dynamic arrays and object identity at runtime.

Import `validatePlugins` and the `PluginDiagnostic` type from `@one-touch/manager` to check a dynamic list before installation. `validatePlugins(plugins, rules?)` returns an empty array on success. Use the [diagnostic codes](https://one-touch.ntnyq.dev/develop/plugin-api#registration-diagnostics), zero-based indices and dependency paths to locate failures without running `resolveOptions` or `setup`.

`PluginInspection<P, TAbsent>` describes the three snapshot queries. Use the descriptor union for `P`. Framework bindings use `undefined` for `TAbsent` when no manager is mounted.

Before any setup, the manager rejects missing requirements and duplicate, self, circular, out-of-order or mismatched references. Registration order stays fixed. Subscribe only during setup and only to direct providers. After arbitration, application listeners run first, then eligible plugins synchronously in subscription order. Disabled, filtered or eliminated consumers are skipped. Subscriptions count toward `isEventNeeded` and survive reset. The returned unsubscribe function is idempotent. Failed setup, replacement and destruction dispose the affected installation’s subscriptions.

## Plugin registration order

For explicit registrations, pass overrides in `options[name]`. Keep `plugins`, `rules`, callbacks, clocks and tracing at the top level. Call `updateOptions({ pan: { threshold: 8 } })` with the settings map directly when `pan` is installed.

For typed wrappers, `CheckedPlugins<Plugins, Prefix>` from `@one-touch/manager` checks the supplied tuple after an optional prefix of preinstalled plugins. Required providers and any installed optional providers must precede their consumers. Pass an inline tuple or preserve it with `as const`. TypeScript checks event names and generated callbacks across the tuple, including any preset plugins. The manager checks dynamic arrays and object identity before setup.

## Inspect installed plugins

The three manager queries return independent read-only snapshots. They preserve the current gesture and never rerun `setup` or `resolveOptions`.

- `getPlugins()` lists `name`, `events`, `protocol` and `meta` in registration order, including disabled plugins. Authors can supply `meta.description`, `meta.tags` and the release version in `meta.version`. The separate `protocol` field matches `PLUGIN_PROTOCOL`.
- `getDependencyGraph()` lists registered names in `nodes`. Each entry in `edges` points from `consumer` to `provider`, with required dependencies first for each consumer. Missing optional providers remain in the graph with both `required` and `installed` set to `false`.
- `getPluginOptions(name)` accepts registered names only. It returns plugin `defaults`, the `factory` options, explicit manager `overrides` and the `resolved` value passed to `setup`.

Check individual fields for `undefined` before use. Snapshots copy arrays and own enumerable data fields, preserving cycles. Functions, accessors, typed arrays and `DataView` appear as `undefined`. Plugins still receive the original values.

## Plugin lifecycle tracing

Pass both `trace` and `lifecycleNow: () => performance.now()` to time plugins. The manager skips timing if either option is absent. Filter on `entry.kind === 'lifecycle'` to read the registration name `plugin`, operation `phase`, completion status `outcome`, logical `timeStamp` and elapsed `durationMs`.

Import `createDebugger` from `one-touch/devtools` or `@one-touch/devtools`. Pass `inspector.trace` to the manager and call `inspector.getPluginStats(manager.getPlugins())` to group calls by registration and phase in inventory order. Each row reports `count` and four durations in milliseconds, `totalMs`, `meanMs`, `p95Ms` and `maxMs`.

## Plugin diagnostics

In `trace(entry)`, narrow `GestureTrace` with `entry.kind === 'debug'` to read `plugin`, `label`, the scalar `value` and logical `timeStamp` in milliseconds. Diagnostics arrive synchronously in call order without emitting gestures or changing arbitration. The standalone `@one-touch/manager` package exports `TRACE.debug`.

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
