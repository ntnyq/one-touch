# Plugin development plan

Stages 12–19 are complete. Plugin stages are numbered independently of the [project roadmap](../develop/roadmap.md). See the [plugin API](../develop/plugin-api.md) and [plugin protocol](../develop/plugin-protocol.md) for current behavior.

These stages retain protocol v1, synchronous hooks and the registration order supplied by the caller. Revisit dynamic installation and removal, asynchronous hooks and automatic dependency sorting separately if an application needs them.

## Stage 12. Plugin inventory, dependency graph and configuration queries

Implemented [`getPlugins()`, `getDependencyGraph()` and `getPluginOptions(name)`](../develop/plugin-api.md#inspect-installed-plugins).

### Implementation

1. Design read-only queries in `@one-touch/manager`. List names, events and `meta` fields in registration order. Include version, description and tags. Distinguish the plugin version from `PLUGIN_PROTOCOL`.
2. Reuse registration validation to build a dependency graph. Direct each edge from consumer to provider and mark it as required or optional. Identify absent optional providers and preserve registration order.
3. Support configuration queries by plugin name. Distinguish defaults, factory settings, manager overrides and the result of `resolveOptions`. Reuse the installed result to avoid calling plugin code during inspection.

### Acceptance criteria

- Test name and object references with the same plugins. Preserve validation before setup for missing requirements, duplicates, incorrect order and mismatched objects.
- Type tests restrict queries to registered names. Mutating query results cannot change active plugin settings.
- Successful `updateOptions` calls expose the new settings. Failed installations leave the previous settings visible. Queries neither rerun `setup` nor interrupt gestures.

## Stage 13. Lifecycle tracing and plugin performance

Implemented [plugin lifecycle tracing](../packages/devtools.md#plugin-lifecycle-tracing) and `getPluginStats()`. See the [overhead measurements](../develop/benchmarks.md#plugin-tracing).

### Implementation

1. Extend the existing [trace and debugging tools](../packages/devtools.md) with opt-in tracing for setup, input hooks, timers, reset and destruction. Record plugin, phase, outcome and elapsed time. Exclude native events and application payloads.
2. Correlate frames using logical time and measure durations with an injectable monotonic clock. Group call counts, total, mean, P95 and maximum duration by plugin and phase. Report durations in milliseconds.
3. Connect traces to the stage 12 inventory. Keep lifecycle records, `debug` measurements and recognition decisions separate. Document how timings account for nested calls.

### Acceptance criteria

- Verify the statistics with a controlled clock. Cover zero duration, nested dispatch, callback errors and cleanup after failed setup. Preserve original errors and cleanup order.
- With tracing off, skip performance clock reads. Replay the same recording with tracing on and off, compare event order, arbitration and timers, and report overhead using the [benchmark procedure](../develop/benchmarks.md).

## Stage 14. Third-party plugin template and protocol compatibility

See the [third-party plugin template, protocol tests and compatibility record](../develop/plugin-template.md).

### Implementation

1. Provide a standalone TypeScript template using public imports. Demonstrate option resolution, local events, instance extensions, required and optional dependencies, and resource cleanup.
2. Build reusable protocol tests with [`createPluginTester`](../packages/test-utils.md). Cover single and combined installations, protocol mismatches, dependency order, payloads, reset, destruction and rollback after failed setup.
3. Write English and Chinese guides covering package entry points, dependency versions, declarations, compatibility claims, debugging and pre-release checks. Record the combinations of plugin, manager and protocol versions tested.

### Acceptance criteria

- Install packed artifacts in an independent consumer project. Run the template tests and verify event and extension types under both NodeNext and Bundler module resolution.
- Reject incompatible protocols before any plugin runs `setup`. Compatible combinations leave no pending timers after reset or destruction. Reinstallation never invokes stale subscriptions.
- Follow the same example in both guides and verify imports, commands and expected output.

## Stage 15. Recover from failed plugin installation in framework bindings {#stage-15}

Implemented [recovery from failed manager updates](../packages/bindings.md#failed-updates). The binding keeps the previous manager, subscriptions and timer deadlines until the replacement is ready.

### Implementation

1. Prepare the replacement manager in `@one-touch/bindings` before detaching the current one. Keep the current settings, target and callbacks until registration, `resolveOptions` and `setup` succeed.
2. On failure, release resources acquired by the failed installation and rethrow the original error. Allow a later update to retry, including after a failed first mount.
3. On success, restore enablement and outstanding subscriptions once, switch input to the new manager and dispose of the old one. Keep callback-only updates on the existing manager.

### Acceptance criteria

- Start a 300 ms long press. At 200 ms, make a replacement plugin throw in `setup`. The original extension remains available and the original listener fires exactly once at 300 ms. Repeat with invalid registration and option resolution errors.
- Verify that a successful retry removes old timers and listeners, preserves pending `once` subscriptions and never restores a consumed one. Cover unmount after failure and cleanup callbacks that throw.

## Stage 16. Type checks for event and callback conflicts {#stage-16}

[`CheckedPlugins`](../api/registrations.md#checked-plugins) now checks [event and callback name conflicts](../develop/plugin-api.md#event-conflicts). TypeScript reports the conflicting key for fixed tuples. Dynamic lists still undergo validation before setup.

### Implementation

1. For fixed tuples, compare known event names and their generated `onXxx` keys across all registrations, including preset plugins. Flag duplicate events, duplicate callback keys and callbacks that collide with `onInput`.
2. Use the same checks in managers, presets, framework bindings and `createPluginTester`. Preserve inference for local events, module augmentation, native event types and extensions.
3. Leave ambiguous unions, widened arrays and object identity checks to the runtime validator. Use `options[name]` even when the name matches a host control.

### Acceptance criteria

- Reject two plugins declaring `step` even when their payload types match. Also reject `step` and `Step` mapping to the same `onStep` callback and an event named `input` claiming `onInput`. Allow a plugin named `onStep` alongside an emitter of `step`.
- Run positive and negative type cases against packed declarations under NodeNext and Bundler. With dynamic arrays, the same conflicts still fail before the first `setup` call.

## Stage 17. Registration checks before installation {#stage-17}

Implemented [`validatePlugins(plugins, rules?)` and `PluginDiagnostic`](../develop/plugin-api.md#registration-diagnostics). Checks cover the stage 16 conflicts and distinguish misplaced providers from dependency cycles before installation.

### Implementation

1. Share the manager's protocol, name, event, dependency and [composition rule](../guide/composition.md) checks with a read-only validation function that accepts the ordered plugin list and rules.
2. Return structured diagnostics with a stable code, registration indices, relevant names and the conflicting key or dependency path. Distinguish missing providers, mismatched object references, incorrect order and cycles.
3. Preserve the manager's existing exceptions and validation order. Run additional path analysis only for diagnostics. Keep the supplied order and leave option resolution to installation.

### Acceptance criteria

- For a consumer `A` registered before its provider `B`, identify the required order. For a cycle, report the full path `A → B → C → A`. Accept an absent optional provider and flag one registered too late.
- Compare validation and installation on the same descriptors and rules, including stage 16 conflicts, observers in competition groups and repeated group members. Validation calls neither `resolveOptions` nor `setup` and leaves the input unchanged.

## Stage 18. Plugin inspection in framework bindings {#stage-18}

Implemented [plugin inspection in framework bindings](../develop/plugin-api.md#binding-inspection) across all six adapters.

### Implementation

1. Forward `getPlugins()`, `getDependencyGraph()` and `getPluginOptions(name)` through the shared `gesture` handle. Infer names and resolved settings from the preset or explicit plugin tuple.
2. Read the active manager on each call. Return `undefined` before mount and after disposal. Preserve the manager's unknown-name error while mounted.
3. Cover React, Vue, Angular, Solid, Svelte's `action.gesture` and React Native. Show how to pass the inventory to [`getPluginStats()`](../packages/devtools.md#plugin-lifecycle-tracing).

### Acceptance criteria

- Verify the returned settings after an option patch, a successful rebuild and a failed rebuild. Earlier snapshots stay unchanged. Queries never reinstall plugins or interrupt an active gesture.
- Check that preset bindings include built-ins, explicit bindings expose only selected plugins and unregistered names fail type checks. Verify mount, disposal and remount in adapter tests.

## Stage 19. Selective event subscriptions in plugin tests {#stage-19}

Implemented [selective event subscriptions](../packages/test-utils.md#record-events) with `createPluginTester({ plugins, recordEvents })`. Existing calls still record all declared events.

### Implementation

1. Keep the default of recording all events. Allow a typed list of events to record, including an empty list. Keep tester settings separate from plugin option keys.
2. Subscribe only to the selected events. Keep payload assertions scoped to the recorded history and use `traces` to inspect dispatch without adding listeners.
3. Compare the tester with a manager driven by the same logical clock. Cover application listeners, direct dependency subscriptions and composition rules independently.

### Acceptance criteria

- With only `longPress` installed, no rules and an empty list, pressing schedules zero tasks. Selecting `longPress` schedules one. Verify the deadline, cancellation and cleanup with `clock.getPendingCount()`.
- With no automatic subscriptions, an internal subscriber or a race rule can still require the event. Verify the trace, recorded payloads and timer counts separately. Existing tests and the [third-party template](../develop/plugin-template.md) pass unchanged in the default mode.
