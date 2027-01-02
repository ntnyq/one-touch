# one-touch-press-counter

This press counter uses public OneTouch imports and demonstrates delayed activation, bonus points and dependency checks.

```sh
pnpm install
pnpm run build
pnpm run typecheck
pnpm test
pnpm pack
```

`tests/example.test.ts` checks the score and delay with Vitest. The delay rounds up from 24.5 to 25 ms and the bonus provider makes this press worth two points.

```ts
import { createPluginTester } from '@one-touch/test-utils'
import { bonus, counter, pulse } from 'one-touch-press-counter'
import { expect, test } from 'vitest'

test('rounds the delay up and applies bonus points', () => {
  const tester = createPluginTester([pulse, bonus, counter], {
    pulse: {
      delayMs: 24.5,
    },
  })

  tester.press()
  tester.advance(25)
  tester.assertEvents(['pulseReady', 'counted'])
  const { count, delayMs } = tester.assertEvent('counted')

  expect(tester.gesture.extensions.counter.read()).toBe(count)
  expect(count).toBe(2)
  expect(delayMs).toBe(25)
  tester.destroy()
})
```

## Entry points and declarations

- Import `definePlugin` from `@one-touch/plugin` for all three plugins. `pulse` and `counter` use event dictionaries for local payloads. `bonus` provides an extension with an empty event array (`events: []`).
- `src/index.ts` exports `pulse`, `bonus`, `counter` and `SUPPORTED_PROTOCOLS`. The root `exports["."]` maps `types` to `dist/index.d.ts` and `import` to `dist/index.js`. Relative imports use `.js` extensions and TypeScript emits both declarations and ESM.
- `pulse` validates `delayMs` in `resolveOptions` with a 100 ms default. Lifting the first contact early stops the timer even if other contacts remain. Cancellation also stops the timer. `onReset` and `onDispose` clear the timer reference. The local `pulseReady` payload uses `event<number>()`.
- `counter` subscribes to its required provider `pulse` and reads the optional `bonus` extension. Register the same exported provider objects before the consumer. Without `bonus`, a press adds one point. Use `events: []` for an extension-only plugin. Each installation owns the state created in `setup`.
- Applications import `createManager` from `@one-touch/manager` and call `createManager({ plugins: [pulse, bonus, counter], options: { pulse: { delayMs: 25 } } })`. Subscribe with `manager.subscribe('counted', listener)` and read `manager.extensions.counter.read()`. Read extensions again after settings change and call `manager.destroy()` on unmount.

## Compatibility record

| Plugin                                                | Manager                                    | Plugin SDK                                | Test utilities                                | Protocol | Result                                                        |
| ----------------------------------------------------- | ------------------------------------------ | ----------------------------------------- | --------------------------------------------- | -------- | ------------------------------------------------------------- |
| `one-touch-press-counter@0.1.0`                       | `@one-touch/manager@__ONE_TOUCH_VERSION__` | `@one-touch/plugin@__ONE_TOUCH_VERSION__` | `@one-touch/test-utils@__ONE_TOUCH_VERSION__` | 1        | Standalone and combined installs, NodeNext and Bundler passed |
| Simulated invalid registration from the same template | `__ONE_TOUCH_VERSION__`                    | `__ONE_TOUCH_VERSION__`                   | `__ONE_TOUCH_VERSION__`                       | 2        | Rejected before any `setup`                                   |

The template declares the host manager and plugin SDK in `peerDependencies`. OneTouch dependencies match the CLI version. The CLI queries the npm registry for the latest releases of `@types/node`, `typescript`, `vite` and `vitest` and writes caret ranges such as `^1.2.3` to `devDependencies`. If a lookup fails, the CLI uses the same range format with the version installed at build time for that tool. Commit the lockfile to reuse those versions. The protocol number is independent of npm versions. `SUPPORTED_PROTOCOLS` explicitly lists tested protocols. Module initialization checks the SDK's `PLUGIN_PROTOCOL`, and the manager validates each registration's `protocol`. Verify each new combination and update the table before widening a compatibility claim.

## Debugging and release checks

1. Inspect `meta.version` and `protocol` in `manager.getPlugins()`, verify order with `getDependencyGraph()` and check the delay in `getPluginOptions('pulse').resolved`. Pass both `trace` and `lifecycleNow` for timing diagnostics.
2. Adapt `tests/protocol.test.ts`. The default checks assume a provider that starts one timer on press and a consumer with one required and one optional provider. `counter.test.ts` also checks payloads, rollback after failed setup, replacement and isolation of old subscriptions.
3. When renaming the package, update test self-imports and the manifest import. Keep `PLUGIN_VERSION` in sync with the package version. Inspect the `pnpm pack` file list for the entry point, all internal ESM modules, declarations and both READMEs.
4. Install the plugin archive, host dependencies, test utilities, Vite, Vitest, Node types and TypeScript in an empty project. Copy `tests/` and the test scripts and rerun `pnpm run typecheck` and `pnpm test`. NodeNext and Bundler check event payloads, extension results and rejection of invalid events and dependency order. Verify the package name, license and publishing permissions before release.
