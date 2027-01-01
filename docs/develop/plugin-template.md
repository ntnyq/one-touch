# Third-party plugin template

Copy [`templates/press-counter`](https://github.com/ntnyq/one-touch/tree/main/templates/press-counter) outside the workspace. The ESM package uses public imports only. It needs no workspace aliases, global event declarations or shared TypeScript configuration.

## Run the example

Run this command at the repository root. The release test packs OneTouch, installs the archives in a temporary author project, builds the plugin and installs its tarball in a separate consumer. Both projects run the same type checks, example and seven protocol tests.

```sh
pnpm run test:packages -t "external plugin"
```

For standalone development, run the commands below in the copied directory. Your registry must provide the versions listed below. To test unpublished builds, run `pnpm run release:pack` at the repository root and use `overrides` in the independent project's `pnpm-workspace.yaml` to point direct and transitive OneTouch dependencies at their `file:` archives in `.artifacts/tarballs/`.

```sh
pnpm install
pnpm run build
pnpm run typecheck
pnpm test
pnpm pack
```

`tests/example.mjs` prints `2 25`. The delay rounds up from 24.5 to 25 ms and the bonus provider makes this press worth two points.

```js
import assert from 'node:assert/strict'
import { createPluginTester } from '@one-touch/test-utils'
import { bonus, counter, pulse } from 'one-touch-press-counter'

const tester = createPluginTester([pulse, bonus, counter], {
  pulse: {
    delayMs: 24.5,
  },
})

tester.press()
tester.advance(25)
tester.assertEvents(['pulseReady', 'counted'])
const { count, delayMs } = tester.assertEvent('counted')

assert.equal(tester.gesture.extensions.counter.read(), count)
assert.equal(count, 2)
assert.equal(delayMs, 25)
console.log(count, delayMs)
tester.destroy()
```

## Entry points and declarations

- Import `definePlugin` from `@one-touch/plugin` for all three plugins. `pulse` and `counter` use event dictionaries for local payloads. `bonus` provides an extension with an empty event array (`events: []`).
- `src/index.ts` exports `pulse`, `bonus`, `counter` and `SUPPORTED_PROTOCOLS`. The root `exports["."]` maps `types` to `dist/index.d.ts` and `import` to `dist/index.js`. Relative imports use `.js` extensions and TypeScript emits both declarations and ESM.
- `pulse` validates `delayMs` in `resolveOptions` with a 100 ms default. Lifting the first contact early stops the timer even if other contacts remain. Cancellation also stops the timer. `onReset` and `onDispose` clear the timer reference. The local `pulseReady` payload uses `event<number>()`.
- `counter` subscribes to its required provider `pulse` and reads the optional `bonus` extension. Register the same exported provider objects before the consumer. Without `bonus`, a press adds one point. Use `events: []` for an extension-only plugin. Each installation owns the state created in `setup`.
- Applications import `createManager` from `@one-touch/manager` and call `createManager({ plugins: [pulse, bonus, counter], options: { pulse: { delayMs: 25 } } })`. Subscribe with `manager.subscribe('counted', listener)` and read `manager.extensions.counter.read()`. Read extensions again after settings change and call `manager.destroy()` on unmount.

## Compatibility record

| Plugin                                                | Manager                    | Plugin SDK                | Test utilities                | Protocol | Result                                                        |
| ----------------------------------------------------- | -------------------------- | ------------------------- | ----------------------------- | -------- | ------------------------------------------------------------- |
| `one-touch-press-counter@0.1.0`                       | `@one-touch/manager@0.0.1` | `@one-touch/plugin@0.0.1` | `@one-touch/test-utils@0.0.1` | 1        | Standalone and combined installs, NodeNext and Bundler passed |
| Simulated invalid registration from the same template | 0.0.1                      | 0.0.1                     | 0.0.1                         | 2        | Rejected before any `setup`                                   |

The template declares the host manager and plugin SDK in `peerDependencies`. It pins development packages and TypeScript 7.1.2 in `devDependencies`. The protocol number is independent of npm versions. `SUPPORTED_PROTOCOLS` explicitly lists tested protocols. Module initialization checks the SDK's `PLUGIN_PROTOCOL`, and the manager validates each registration's `protocol`. Verify each new combination and update the table before widening a compatibility claim.

## Debugging and release checks

1. Inspect `meta.version` and `protocol` in `manager.getPlugins()`, verify order with `getDependencyGraph()` and check the delay in `getPluginOptions('pulse').resolved`. Pass both `trace` and `lifecycleNow` for timing diagnostics.
2. Reuse `testProtocol` in `tests/protocol.mjs`. The default checks assume a provider that starts one timer on press and a consumer with one required and one optional provider. Adapt `checkTimerCleanup` to your plugin. `counter.test.mjs` also checks payloads, rollback after failed setup, replacement and isolation of old subscriptions.
3. When renaming the package, update test self-imports and the manifest import. Keep `PLUGIN_VERSION` in sync with the package version. Inspect the `pnpm pack` file list for the entry point, all internal ESM modules, declarations and both READMEs.
4. Install the plugin archive, host dependencies, test utilities and TypeScript in an empty project. Copy `tests/` and the test scripts and rerun `pnpm run typecheck` and `pnpm test`. NodeNext and Bundler check event payloads, extension results and rejection of invalid events and dependency order. Verify the package name, license and publishing permissions before release.
