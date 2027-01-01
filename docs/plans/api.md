# Public API refactoring plan

This plan covers eleven stages of public API changes. Their numbering is independent of the [project roadmap](../develop/roadmap.md) and the [plugin development plan](./plugins.md). All eleven stages are complete. See the [API reference](../api/index.md) for current signatures.

| Stage           | Change                                                              | Migration                                                                    |
| --------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| [1](#stage-1)   | Name optional arguments for nested routing and zoom                 | Low. Replace positional arguments at call sites.                             |
| [2](#stage-2)   | Isolate tester configuration and distinguish overloads              | Low. Keep documented calls.                                                  |
| [3](#stage-3)   | Separate plugin settings from manager and binding controls          | High. Migrate configuration across packages, adapters and examples together. |
| [4](#stage-4)   | Give tap ownership of double-tap settings                           | Medium. Align creation, updates, tests and inspection.                       |
| [5](#stage-5)   | Name the target of the Vue preset binding                           | Low. Move the second argument into the options object.                       |
| [6](#stage-6)   | Name the target of the Vue explicit plugin binding                  | Low. Move the second argument into the options object.                       |
| [7](#stage-7)   | Unify the Core session factory and options                          | Medium. Update imports and calls for both Core entries.                      |
| [8](#stage-8)   | Use one plugin declaration helper                                   | Medium. Migrate recognizers and third-party templates.                       |
| [9](#stage-9)   | Unify manager controls                                              | Low. Replace global pause and resume calls.                                  |
| [10](#stage-10) | Align press and release across test drivers                         | Medium. Migrate tests and examples.                                          |
| [11](#stage-11) | Separate plugin settings from composition rules in tester shortcuts | Medium. Move rules to the object form.                                       |

Stage 2 establishes regression tests before stage 3 changes how settings reach the manager. Stage 4 uses the shared settings type from stage 3. Migrate replaced signatures directly, without deprecation overloads. Preserve public import paths, plugin protocol v1, registration order and synchronous hooks.

## Stage 1. Name optional routing and zoom parameters {#stage-1}

[Routing](../api/manager.md#create-nested-gesture) previously required a placeholder to enable direction changes alone. [Viewport zoom](../api/viewport.md) also accepted two interchangeable point types with different meanings.

| Previous call                                                                | Current call                                                      |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `createNestedGesture(chain, undefined, { reselectOnDirectionChange: true })` | `createNestedGesture(chain, { reselectOnDirectionChange: true })` |
| `createNestedGesture(chain, native)`                                         | `createNestedGesture(chain, { native })`                          |
| `createNestedGesture(chain, native, policy)`                                 | `createNestedGesture(chain, { ...policy, native })`               |
| `view.zoom(2, undefined, delta)`                                             | `view.zoom(2, { delta })`                                         |
| `view.zoom(2, pivot)`                                                        | `view.zoom(2, { pivot })`                                         |
| `view.zoom(2, pivot, delta)`                                                 | `view.zoom(2, { pivot, delta })`                                  |

### Implementation

1. In `manager/src/nested.ts`, keep candidates first. Move the native scrolling predicate into the second argument with `reselectOnDirectionChange`. Preserve contextual typing of the frame and delta, and default reselection to false.
2. In `physics/src/viewport.ts`, keep absolute scale first. Default the pivot to the viewport center and the movement delta to zero independently. Apply movement before scaling and retain the existing bounds.
3. Update routing tests, image preview presets, the vanilla playground and all examples. For an absent focal point, omit `pivot` and retain any supplied `delta`.

### Acceptance criteria

- Keep `createNestedGesture(chain)` and `view.zoom(2)`. Check each option alone and both together. Type tests reject the old callback, bare point and three-argument forms.
- Verify direction reversal, native scroll ownership until release and partial handoff. Compare zoom results using distinct nonzero points, clamped scales and a missing pivot.

## Stage 2. Isolate plugin tester inputs {#stage-2}

The [tester](../api/test-utils.md) now filters settings before creating the manager. In this example, the extra callback is ignored and no subscription requests a long-press timer.

```ts
const options = { longPress: { delay: 300 }, onLongPress: spy }
const tester = createPluginTester({
  plugins: [createLongPress()],
  options,
  recordEvents: [],
})
```

### Implementation

1. Retain the single descriptor and tuple shortcuts with optional plugin settings. Keep the object form with required `plugins` and optional `options`, `rules` and `recordEvents`. Keep the third positional argument removed.
2. Identify arrays first. Check descriptor fields together (`protocol`, `name`, `setup`) and require an array for a configuration's `plugins`. An extra `setup` alone must not select the descriptor branch. Reject ambiguous or malformed inputs before installation. Preserve protocol mismatch diagnostics.
3. Normalize all forms once. Forward only own settings for installed plugins. Read composition rules only from the object form. Ignore unrelated settings such as callbacks and coordinate mappers. The driver supplies the clock and trace sink. In stage 3 pass the filtered map directly to the manager.

### Acceptance criteria

- In the example, starting and advancing 300 ms schedules no long-press timer, invokes no spy and records no events. Exercise extra fields through variables in both shortcuts and the object form.
- Test omitted selection, empty selection, duplicates and unknown names. Validate before setup. Explicit subscribers and dependent plugins can still request events. Check cleanup and traces independently of recorded history.
- Verify tuple inference, event names, rule membership and extension types in a packed consumer. Reject a third argument and cover ambiguous shapes in runtime tests.

## Stage 3. Separate plugin settings from host controls {#stage-3}

[Manager options](../api/manager.md) and [framework bindings](../api/bindings.md) now isolate plugin overrides under `options`. The DOM policy `buttons: 1` and the plugin setting `options.buttons` are independent.

```ts
createManager({
  plugins: [createPan(), meter],
  options: { pan: { threshold: 8 }, meter: { enabled: true } },
  onPan: handlePan,
})

usePluginGesture({
  plugins: [buttonsPlugin],
  options: { buttons: { enabled: true } },
  buttons: 1,
})
```

### Migration

| Previous call                                      | Current call                                                    |
| -------------------------------------------------- | --------------------------------------------------------------- |
| `createManager({ plugins, pan })`                  | `createManager({ plugins, options: { pan } })`                  |
| `usePluginGesture({ plugins, meter, buttons: 1 })` | `usePluginGesture({ plugins, options: { meter }, buttons: 1 })` |
| `createGesture({ plugins, pan, meter })`           | `createGesture({ plugins, pan, options: { meter } })`           |

The `updateOptions(patch)` and tester calls are unchanged. A plugin may now share a name with a callback, so registration diagnostics no longer include `plugin-callback-conflict`.

### Configuration ownership

| Entry                                                                      | Current contract                                                                                                                                                             |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createManager` and explicit plugin bindings                               | Move all plugin overrides to `options[name]`. Keep registrations, rules, clocks, tracing, callbacks and platform policies at the top level.                                  |
| `createGesture` from `one-touch`, `createBasicGesture` and preset bindings | Keep top-level built-in shortcuts such as `pan`. Put additional plugin overrides under `options`. Exclude built-in shortcut keys from this map to prevent duplicate sources. |
| `manager.updateOptions(patch)` and binding proxies                         | Accept the settings map directly, including installed built-ins. Do not wrap the patch in another `options` field.                                                           |
| `createPluginTester`                                                       | Preserve stage 2 calls. Normalize shortcuts into the same manager settings map. Pass composition rules separately as described in [stage 11](#stage-11).                     |

### Implementation

1. Derive one settings map from the checked registration tuple, module augmentation and descriptor option types. Infer registrations only from `plugins`. Preserve literal names and callback payloads. Reject unknown literal keys. Resolve dynamic names against installed plugins before setup or replacement.
2. Read overrides exclusively from the map in installation, patching and inspection. Preserve defaults, factory values, explicit overrides and resolved values separately. Preserve false, zero, opaque values and unchanged references. Stage 4 removed the temporary double-tap alias.
3. Remove restrictions needed solely by flattened settings. Keep event ownership, callback conflict checks and the reserved `onInput` observer. Exercise names such as `trace`, `buttons`, `rules` and `options`. Prevent inherited keys from supplying overrides.
4. Update shared bindings, React, Vue, Angular, Solid, Svelte and React Native. Compare plugin settings per registered name and keep browser policy snapshots separate. Refresh callbacks independently. Migrate presets, test drivers, third-party templates, examples and consumer fixtures in the same change.

### Acceptance criteria

- A browser policy alone leaves the same-named plugin untouched. Changing either setting affects only its intended owner. Test initial overrides, updates, inspection and removal of reactive overrides.
- Type tests accept preset shortcuts and nested custom options. Reject old flat overrides on explicit managers, duplicate built-in sources and settings for absent plugins. Verify dynamic registration lists at runtime.
- Equivalent settings and callback-only changes retain active gestures. Failed replacements preserve the committed manager, subscriptions, timers and query results. Verify target replacement and unmount cleanup.

## Stage 4. Unify double-tap configuration under tap {#stage-4}

The tap factory, manager, bindings and tester share `GestureOptionsMap['tap']`. The preset keeps its top-level `doubleTap` shortcut. Events and callbacks are unchanged.

| Previous call                                        | Current call                                                  |
| ---------------------------------------------------- | ------------------------------------------------------------- |
| `createManager({ plugins, options: { doubleTap } })` | `createManager({ plugins, options: { tap: { doubleTap } } })` |
| `manager.updateOptions({ doubleTap })`               | `manager.updateOptions({ tap: { doubleTap } })`               |
| `createPluginTester(tap, { doubleTap })`             | `createPluginTester(tap, { tap: { doubleTap } })`             |

```ts
const tap = createTap({ doubleTap: { interval: 200 } })
const manager = createManager({
  plugins: [tap],
  options: { tap: { maxDuration: 250, doubleTap: { distance: 12 } } },
})
manager.updateOptions({ tap: { doubleTap: { distance: 16 } } })
manager.getPluginOptions('tap').resolved.doubleTap
createPluginTester({
  plugins: [tap],
  options: { tap: { doubleTap: { distance: 16 } } },
})
```

### Implementation

1. Share the tap settings type across the factory, plugin registry, manager, tester and inspection. Move the separate `doubleTap` key into `tap.doubleTap` in overrides, patches and tester shortcuts. Keep the `doubleTap` event and `onDoubleTap` callback unchanged.
2. Retain top-level `doubleTap` on built-in presets and translate it once when creating tap settings. Keep one spelling per preset field. Avoid propagating nested matching limits to unrelated recognizers that reuse tap thresholds.
3. Merge interval and distance by field in tap-specific code. Apply defaults, factory settings, initial overrides and subsequent patches in order. Preserve omitted fields without introducing general recursive merging. Remove the temporary alias and manager branches keyed on the tap name.

### Acceptance criteria

- In the example, inspection reports factory interval 200 and explicit distance 16. The resolved settings contain both. Test the reverse update, repeated identical patches and invalid limits. Failed updates preserve pending single taps and previous query results.
- Compare factory, manager, tester and preset behavior at time and distance boundaries. Reject legacy override paths and tap patches without an installed tap plugin. Verify a custom plugin named `doubleTap` can own its own settings.

## Stage 5. Name the Vue preset target {#stage-5}

[Vue useGesture](../api/vue.md#use-gesture) accepts an optional `target` field in its options. Both the options and the target accept values, refs or getters. The no-argument call, callback ref and component handlers remain available.

| Previous call                               | Current call                                                 |
| ------------------------------------------- | ------------------------------------------------------------ |
| `useGesture({}, surface)`                   | `useGesture({ target: surface })`                            |
| `useGesture({ onTap }, surface)`            | `useGesture({ target: surface, onTap })`                     |
| `useGesture(() => settings.value, surface)` | `useGesture(() => ({ ...settings.value, target: surface }))` |

Follow element replacement after rendering, detach on null or undefined, and dispose on unmount or scope stop. Skip target resolution during server rendering. Check the removed positional signature against the packed Vue entry.

## Stage 6. Name the Vue explicit plugin target {#stage-6}

[Vue usePluginGesture](../api/vue.md#use-plugin-gesture) accepts one options argument with required `plugins` and optional `target`. Remove the second positional argument and its signature. Keep the single-plugin and tuple shortcuts for `createPluginTester`.

| Previous call                                     | Current call                                                       |
| ------------------------------------------------- | ------------------------------------------------------------------ |
| `usePluginGesture({ plugins }, surface)`          | `usePluginGesture({ plugins, target: surface })`                   |
| `usePluginGesture(() => settings.value, surface)` | `usePluginGesture(() => ({ ...settings.value, target: surface }))` |

Reuse the stage 5 target type in Vue’s `PluginGestureOptions`. Options and targets accept values, refs or getters. The top-level `target` binds an element while `options.target` configures a plugin named `target`. Omit the target to use the callback ref or component handlers.

Verify post-render replacement, nullish detachment, scope disposal and server rendering. Keep plugin instances when only the element changes. Check callback inference and rejection of the old signature against the packed Vue entry.

## Stage 7. Unify the Core session factory and options {#stage-7}

Both `@one-touch/core` and `one-touch/core` now expose [createSession](../api/core.md#create-session) and [CoreGestureOptions](../api/core.md#core-gesture-options). Replace imports of `createGesture` and `GestureOptions` from those entries. The root `one-touch` keeps both names for the preset.

```ts
import { createSession, type CoreGestureOptions } from 'one-touch/core'

const options: CoreGestureOptions = {
  onInput: frame => console.log(frame.center),
}
const session = createSession(options)
session.destroy()
```

Internal sessions, nested routing, adapter tests, examples and benchmarks use `createSession`. Derive `GestureInstance` from that factory. Verify the removals in both runtime exports and packed declarations. Preserve frame delivery, cancellation and destruction. Confirm that the root factory still installs the default recognizers.

## Stage 8. Use one plugin declaration helper {#stage-8}

Both `@one-touch/plugin` and `one-touch/plugin` now expose [definePlugin(definition)](../api/plugin.md#define-plugin) as the only declaration helper. Replace `defineRecognizer(definition)` with `definePlugin(definition)`. Keep the event dictionary and array overloads. Check local event payload inference, observers with empty event lists, dependencies and protocol versions.

## Stage 9. Unify manager controls {#stage-9}

The [gesture manager](../api/manager.md#gesture-manager) now uses `manager.disable()` and `manager.enable()` in place of `manager.pause()` and `manager.resume()`. Disabling input cancels the current session and clears pending tasks. Enabling input waits for a new press and preserves individual exclusions. Use `manager.disable(name)` and `manager.enable(name)` for one plugin. Animation players retain `pause()` and `resume()`.

## Stage 10. Align press and release across test drivers {#stage-10}

[createPluginTester](../api/test-utils.md#create-plugin-tester) now uses `tester.press(point)` and `tester.release(id)` in place of `tester.start(point)` and `tester.end(id)`. The old methods have been removed from both the public type and the runtime object. The input phases remain `start` and `end`.

## Stage 11. Separate plugin settings from composition rules in tester shortcuts {#stage-11}

[createPluginTester](../api/test-utils.md#create-plugin-tester) retains the single-plugin, tuple and object forms. Both shortcuts accept only plugin settings as the second argument. Migrate `createPluginTester(plugins, { tap, rules })` to `createPluginTester({ plugins, options: { tap }, rules })`.

Both shortcuts treat `rules` like any other plugin name. In the object form, `options.rules` configures that plugin independently of composition `rules`. Tests cover invalid shortcut calls in TypeScript, invalid rule members and event selection.

## Verification for each stage

Update affected source examples, unit tests, packed consumer type tests, English and Chinese API pages, package guides, READMEs and the one-touch skill together. Review runtime and declaration snapshot changes for each owning package and aggregate entry. Record removed signatures and replacement calls before marking a stage complete.

Run `pnpm run format:check`, `pnpm run lint`, `pnpm run typecheck`, `pnpm run docs:build`, `pnpm run build`, `pnpm run test` and `pnpm run test:contracts` separately. Check rendered API links with `pnpm run test:e2e e2e/apiReference.spec.ts` when navigation or anchors change.
