<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/angular</h1>

<p align="center">Gesture bindings for Angular</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/angular"><img src="https://img.shields.io/npm/v/@one-touch/angular.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/angular"><img src="https://img.shields.io/npm/dy/@one-touch/angular.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/angular">API Reference</a>
</p>

## Installation

```sh
pnpm add one-touch
```

Install `@angular/core 20–22` and import from `one-touch/angular` or `@one-touch/angular`.

## Exports

- **Functions** `injectGesture`, `injectPluginGesture`
- **Types** `UseGestureOptions`, `PluginGestureOptions`, `GestureBinding`
- **Directive** `OneTouchDirective`

## Usage

### Template directive

Add the standalone `OneTouchDirective` to the component imports. Use `oneTouch` for defaults or bind `[oneTouch]="options"` to a `UseGestureOptions` object. Passing `null` or `undefined` restores the defaults.

```ts
import { Component, signal } from '@angular/core'
import { OneTouchDirective, type UseGestureOptions } from 'one-touch/angular'

@Component({
  selector: 'tap-surface',
  imports: [OneTouchDirective],
  template: `
    <button
      [oneTouch]="options"
      (oneTouchTap)="increment()"
    >
      {{ count() }}
    </button>
  `,
})
export class TapSurface {
  readonly options: UseGestureOptions = { touchAction: 'manipulation' }
  readonly count = signal(0)

  increment() {
    this.count.update(n => n + 1)
  }
}
```

Template outputs include `oneTouchTap`, `oneTouchDoubleTap`, `oneTouchLongPress`, `oneTouchPan`, `oneTouchSwipe`, `oneTouchPinch` and `oneTouchRotate`. The configured callback runs first, then the template receives the same payload as `$event`. Use options callbacks for other gestures.

Use `#surface="oneTouch"` to access the directive and call `surface.binding.gesture.cancel()` to cancel a gesture. Replace the options object to update settings. Removing the element releases the binding.

### Dependency injection

Call `injectGesture` in a component or directive field initializer or constructor. Angular binds the host element after browser rendering, skips binding during server rendering and releases listeners and the session on destruction.

```ts
import { Component, signal } from '@angular/core'
import { injectGesture } from 'one-touch/angular'

@Component({ selector: 'tap-counter', template: '{{ count() }}' })
export class TapCounter {
  readonly count = signal(0)
  readonly step = signal(1)
  readonly binding = injectGesture(() => {
    const step = this.step()
    return { onTap: () => this.count.update(n => n + step) }
  })
}
```

Pass static options or a function that reads signals. Callback updates preserve active contacts and timers. Threshold changes recreate the session. The returned `GestureBinding` exposes controls such as `binding.gesture.cancel()`. To register only selected plugins, import `createTap` from `one-touch/recognizers` and call `injectPluginGesture({ plugins: [createTap()], onTap: console.log })`.

## Plugin registration order

Explicit bindings read plugin settings from `options[name]`. Browser policies stay at the top level. For example, `buttons: 1` filters pointer input while `options.buttons` configures a plugin named `buttons`. Equivalent settings and callback changes preserve active gestures.

The default preset takes built-in settings such as `pan` at the top level. Only additional plugins belong in `options`, for example `{ plugins: [edge], pan: { threshold: 8 }, options: { edge: { width: 32 } } }`.

Select built-ins with `only: ['pan', 'tap']`. Omit `only` for all nine or pass `[]` for just the appended plugins. Select `tap` for single and double taps. Array order does not change dispatch order. An equivalent set of names preserves active contacts and timers. Adding or removing a name rebuilds the manager. Use an inline array or `as const` for precise event and option types.

`injectGesture` checks `plugins` after the selected built-ins. Refer to these providers by name, such as `requires: ['tap']`. `injectPluginGesture` checks only the supplied tuple. Required providers and any installed optional providers must precede their consumers. Pass an inline tuple or preserve it with `as const`. TypeScript checks event names and generated callbacks across the tuple, including any preset plugins. The manager checks dynamic arrays and object identity before setup.

Use `binding.gesture` to access the session. Registered plugins determine the event names and payloads for `subscribe(name, listener)` and `once(name, listener)`. Both return an unsubscribe function. Access typed extensions by plugin name, for example `binding.gesture.extensions.tap?.hasPendingTap()` with the preset. For explicit annotations use `GestureBinding<TRaw, typeof plugins>` with the preset and `GestureBinding<TRaw, typeof plugins, false>` for the supplied tuple alone.

Call `getPlugins()`, `getDependencyGraph()` and `getPluginOptions(name)` on `binding.gesture` to inspect the current manager. They return `undefined` before mount and after disposal. A failed replacement keeps the previous snapshots available.

Subscriptions can start before mount and survive manager replacement. `once` removes its listener before the first call. Unmount clears subscriptions. Extension entries are `undefined` before mount, while their plugin is absent and after unmount. Read them again after a successful rebuild. If plugin installation fails, the binding rethrows the original error. While the component stays mounted, the previous manager retains its contacts, callbacks, subscriptions and timer deadlines.

Call `gesture.disable(name)` or `gesture.enable(name)` for one plugin. Call `gesture.disable()` to cancel the current session and clear pending tasks. After `gesture.enable()`, input starts with a new press. Replacing the manager preserves each plugin’s enabled state. After mount, call `gesture.updateOptions(patch)` with registered option keys, for example `gesture.updateOptions({ pan: { threshold: 8 } })` with the preset. Changed settings cancel the gesture and reinstall plugins while retaining subscriptions. Patches affect only the current manager and are ignored before mount. Keep persistent changes in framework options.

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
