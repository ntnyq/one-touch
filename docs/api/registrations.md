---
outline: 2
pageClass: api-detail
---

# Plugin registration {#overview}

## validatePlugins() {#validate-plugins}

Check plugin declarations, dependencies and composition rules before installation.

- **Import** `one-touch/manager`, `@one-touch/manager`

- **Type**

  ```ts
  function validatePlugins(
    plugins: readonly PluginRegistration[],
    rules?: readonly CompositionRule[],
  ): readonly PluginDiagnostic[]
  ```

- **Details**

  Pass the complete list in installation order. `rules` defaults to `[]`. The function leaves both arrays unchanged and skips `resolveOptions` and `setup`. An empty result means the declarations passed. Fix protocol, descriptor and naming errors before checking dependencies and rules again.

- **Example**

  ```ts
  import { createRaceRule, validatePlugins } from 'one-touch/manager'
  import { createPan, createSwipe } from 'one-touch/recognizers'

  const plugins = [createPan(), createSwipe()] as const
  const rules = [createRaceRule('pan', 'swipe')]
  const issues = validatePlugins(plugins, rules) // []
  ```

- **See also**

  [PluginDiagnostic](#plugin-diagnostic) · [CompositionRule](./composition.md#composition-rule) · [createManager()](./manager.md#create-manager) · [Package guide](../packages/manager.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/diagnostics.ts)

## PluginDiagnostic {#plugin-diagnostic}

Identify a failed registration by code, plugin position, conflicting key or dependency path.

- **Import** `one-touch/manager`, `@one-touch/manager`

- **Type**

  ```ts
  interface PluginDiagnostic {
    readonly code: (typeof REGISTRATION_ERROR)[keyof typeof REGISTRATION_ERROR]
    readonly message: string
    readonly plugin?: string
    readonly pluginIndex?: number
    readonly relatedPlugin?: string
    readonly relatedIndex?: number
    readonly key?: string
    readonly path?: readonly string[]
    readonly required?: boolean
    readonly ruleIndex?: number
  }
  ```

- **Details**

  Branch on the [stable codes](../develop/plugin-api.md#registration-diagnostics) in `code`. Use `message` for display. `plugin` names the registration or rule member, and `relatedPlugin` names the conflicting owner or dependency. `pluginIndex`, `relatedIndex` and `ruleIndex` are zero-based and omitted when unavailable.

  `key` identifies a conflicting name, event or callback. `path` runs from consumer to provider and repeats the starting name for a cycle. `required` is `true` for `requires` and `false` for `optional`.

- **Example**

  ```ts
  import { validatePlugins } from 'one-touch/manager'
  import type { PluginDiagnostic } from 'one-touch/manager'
  import { createPan } from 'one-touch/recognizers'

  const issues: readonly PluginDiagnostic[] = validatePlugins([
    createPan(),
    createPan(),
  ])
  const duplicate = issues.find(issue => issue.code === 'duplicate-plugin')
  const index = duplicate?.pluginIndex // 1
  ```

- **See also**

  [validatePlugins()](#validate-plugins) · [PluginRegistration](#plugin-registration) · [Package guide](../packages/manager.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/types.ts)

## PluginInspection {#plugin-inspection}

Read the installed plugins, their dependencies and their effective settings.

- **Import** `@one-touch/manager`

- **Type**

  ```ts
  interface PluginInspection<P extends PluginRegistration, TAbsent = never> {
    getPlugins():
      | readonly Pick<P, 'name' | 'events' | 'protocol' | 'meta'>[]
      | TAbsent
    getDependencyGraph():
      | {
          readonly nodes: readonly P['name'][]
          readonly edges: readonly DependencyEdge[]
        }
      | TAbsent
    getPluginOptions<Name extends P['name']>(
      name: Name,
    ): Settings<P>[Name] | TAbsent
  }
  ```

- **Details**

  `P` is the union of registered descriptors. Managers use the default `never` for `TAbsent`. Bindings use `undefined` before mount and after disposal. Each call returns a fresh snapshot in registration order. Edges run from consumer to provider. Options include `defaults`, `factory`, `overrides` and `resolved`. An active manager throws for an unknown name.

- **Example**

  ```ts
  import { createManager } from '@one-touch/manager'
  import type { PluginInspection } from '@one-touch/manager'
  import { createPan } from 'one-touch/recognizers'

  const pan = createPan()
  const manager = createManager({ plugins: [pan] })
  const queries: PluginInspection<typeof pan> = manager
  const settings = queries.getPluginOptions('pan').resolved
  manager.destroy()
  ```

- **See also**

  [GestureManager](./manager.md#gesture-manager) · [GestureBinding](./bindings.md#gesture-binding) · [Package guide](../packages/manager.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/inspection.ts)

## CheckedPlugins {#checked-plugins}

Check dependency order, event ownership and callback names across a plugin tuple.

- **Import** `@one-touch/manager`

- **Type**

  ```ts
  type CheckedPlugins<
    Plugins extends readonly PluginRegistration[],
    Prefix extends readonly PluginRegistration[] = readonly [],
  > = Plugins & NoInfer<CheckRegistrations<readonly [...Prefix, ...Plugins]>>
  ```

- **Details**

  `Prefix` contains preinstalled plugins. The check covers dependencies, plugin names, event names and generated callback keys across both tuples. Only `Plugins` participates in inference.

  For example, `step` and `Step` both generate `onStep`. A plugin named `onStep` can coexist with the callback because its settings use `options.onStep`. The session reserves `onInput`. See [examples and resolutions](../develop/plugin-api.md#event-conflicts).

- **Example**

  ```ts
  import type { CheckedPlugins } from '@one-touch/manager'
  import { createPan, createTap } from 'one-touch/recognizers'

  const prefix = [createTap()] as const
  const extra = [createPan()] as const
  const checked: CheckedPlugins<typeof extra, typeof prefix> = extra
  ```

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [Package guide](../packages/manager.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/types.ts)

## PluginEvents {#plugin-events}

Resolve each event from its owner, including multi-event registrations.

- **Import** `@one-touch/manager`

- **Type**

  ```ts
  type PluginEvents<P extends PluginRegistration, TRaw = unknown> = {
    [K in P['events'][number]]: EventPayload<P, K, TRaw>
  }
  ```

- **Example**

  ```ts
  import type { PluginEvents } from '@one-touch/manager'
  import { createTap } from 'one-touch/recognizers'
  type TapEvents = PluginEvents<ReturnType<typeof createTap>>
  ```

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [Package guide](../packages/manager.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/types.ts)

## PluginRegistration {#plugin-registration}

Heterogeneous registration boundary. Each definition checks its own context.

- **Import** `@one-touch/manager`

- **Type**

  ```ts
  type PluginRegistration = {
    readonly protocol: typeof PLUGIN_PROTOCOL
    readonly name: string
    readonly requires?: readonly PluginDependency[]
    readonly optional?: readonly PluginDependency[]
    readonly events: readonly string[]
    readonly enabled?:
      | boolean
      | ((frame: GestureFrame, options: never) => boolean)
    readonly apply?: (frame: GestureFrame, options: never) => boolean
    readonly options?: unknown
    readonly defaults?: object | undefined
    readonly mergeOptions?: (current: never, patch: never) => unknown
    readonly meta?: PluginMeta
    readonly resolveOptions?: (options: never) => unknown
    setup: (context: never) => PluginHooks<unknown> & {
      extension?: unknown
    }
  }
  ```

- **Example**

  ```ts
  import type { PluginRegistration } from '@one-touch/manager'

  const names = (plugins: readonly PluginRegistration[]) =>
    plugins.map(plugin => plugin.name)
  ```

- **See also**

  [PLUGIN_PROTOCOL](./plugin.md#plugin-protocol) · [PluginDependency](./plugin.md#plugin-dependency) · [GestureFrame](./core.md#gesture-frame) · [PluginMeta](./plugin.md#plugin-meta) · [Package guide](../packages/manager.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/types.ts)
