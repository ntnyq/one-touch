<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/svelte</h1>

<p align="center">Gesture bindings for Svelte</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/svelte"><img src="https://img.shields.io/npm/v/@one-touch/svelte.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/svelte"><img src="https://img.shields.io/npm/dy/@one-touch/svelte.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/svelte">API Reference</a>
</p>

## Installation

```sh
pnpm add one-touch svelte
```

Install `svelte ^5.0.0` and import from `one-touch/svelte` or `@one-touch/svelte`.

## Exports

- **Functions** `gesture`, `pluginGesture`
- **Types** `UseGestureOptions`, `PluginGestureOptions`

## Usage

Use `<div use:gesture={options} />` in a component. Svelte calls `update` on parameter changes and `destroy` when removing the element. Each node owns its listeners and timers.

```ts
import { gesture } from 'one-touch/svelte'
import type { UseGestureOptions } from 'one-touch/svelte'

export const options: UseGestureOptions = {
  onTap: frame => console.log(frame.center),
}
export { gesture }
```

```svelte
<script>
  import { gesture } from 'one-touch/svelte'
  const options = { onTap: event => console.log(event.center) }
</script>

<div use:gesture={options}>Tap</div>
```

Callback changes preserve contacts and timers. Threshold changes reinstall the session. Use `pluginGesture` with a `plugins` tuple for explicit recognizers and inferred callbacks and rules.

## Plugin registration order

Explicit bindings read plugin settings from `options[name]`. Browser policies stay at the top level. For example, `buttons: 1` filters pointer input while `options.buttons` configures a plugin named `buttons`. Equivalent settings and callback changes preserve active gestures.

The default preset takes built-in settings such as `pan` at the top level. Only additional plugins belong in `options`, for example `{ plugins: [edge], pan: { threshold: 8 }, options: { edge: { width: 32 } } }`.

Select built-ins with `only: ['pan', 'tap']`. Omit `only` for all nine or pass `[]` for just the appended plugins. Select `tap` for single and double taps. Array order does not change dispatch order. An equivalent set of names preserves active contacts and timers. Adding or removing a name rebuilds the manager. Use an inline array or `as const` for precise event and option types.

`gesture` checks `plugins` after the selected built-ins. Refer to these providers by name, such as `requires: ['tap']`. `pluginGesture` checks only the supplied tuple. Required providers and any installed optional providers must precede their consumers. Pass an inline tuple or preserve it with `as const`. TypeScript checks event names and generated callbacks across the tuple, including any preset plugins. The manager checks dynamic arrays and object identity before setup.

Call `gesture(node, options)` or `pluginGesture(node, options)` directly to get the action. Use `action.gesture` to access the session. Registered plugins determine the event names and payloads for `subscribe(name, listener)` and `once(name, listener)`. Both return an unsubscribe function. Access typed extensions by plugin name, for example `action.gesture.extensions.tap?.hasPendingTap()` with the preset.

Call `getPlugins()`, `getDependencyGraph()` and `getPluginOptions(name)` on `action.gesture` to inspect the current manager. They return `undefined` before mount and after disposal. A failed replacement keeps the previous snapshots available.

Subscriptions can start before mount and survive manager replacement. `once` removes its listener before the first call. Unmount clears subscriptions. Extension entries are `undefined` before mount, while their plugin is absent and after unmount. Read them again after a successful rebuild. If plugin installation fails, the binding rethrows the original error. While the component stays mounted, the previous manager retains its contacts, callbacks, subscriptions and timer deadlines.

Call `gesture.disable(name)` or `gesture.enable(name)` for one plugin. Call `gesture.disable()` to cancel the current session and clear pending tasks. After `gesture.enable()`, input starts with a new press. Replacing the manager preserves each plugin’s enabled state. After mount, call `gesture.updateOptions(patch)` with registered option keys, for example `gesture.updateOptions({ pan: { threshold: 8 } })` with the preset. Changed settings cancel the gesture and reinstall plugins while retaining subscriptions. Patches affect only the current manager and are ignored before mount. Keep persistent changes in framework options.

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
