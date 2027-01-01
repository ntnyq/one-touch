import { validateDependencies } from './dependencies.ts'
import type { DependencyEdge } from './dependencies.ts'
import { readOption, resolveContextOptions } from './options.ts'
import { validateRegistrations } from './registry.ts'
import type { PluginRegistration } from './types.ts'

/**
 * Snapshots exclude functions and binary views. TypeScript cannot distinguish
 * enumerable data from accessors or inherited fields, so readers check each field.
 */
type Snapshot<T> = T extends ((...args: never[]) => unknown) | ArrayBufferView
  ? undefined
  : T extends object
    ? { readonly [K in keyof T]?: Snapshot<T[K]> }
    : T

/**
 * Select the registration by name before projecting its installation layers.
 */
type Settings<P extends PluginRegistration> = {
  [K in P as K['name']]: {
    /**
     * Base fields declared by the plugin.
     */
    readonly defaults: Snapshot<K['defaults']>
    /**
     * Options supplied when constructing the plugin.
     */
    readonly factory: Snapshot<K['options']>
    /**
     * Explicit manager fields, including successful patches.
     */
    readonly overrides: Snapshot<K['options']>
    /**
     * Value supplied to setup after normalization.
     */
    readonly resolved: Snapshot<ReturnType<NonNullable<K['resolveOptions']>>>
  }
}

/**
 * Registration and configuration queries for one manager or framework binding.
 * @template P - Union of the registered descriptors.
 * @template TAbsent - Result when no manager is mounted.
 * @default never
 */
export interface PluginInspection<
  P extends PluginRegistration,
  TAbsent = never,
> {
  /**
   * List registrations in input dispatch order, including disabled plugins.
   * @returns Names, events, protocol and author metadata.
   * @example
   * ```typescript
   * import { createGesture } from 'one-touch'
   * const names = createGesture().getPlugins().map(plugin => plugin.name)
   * ```
   */
  getPlugins():
    | readonly Pick<P, 'name' | 'events' | 'protocol' | 'meta'>[]
    | TAbsent
  /**
   * Inspect direct dependencies without sorting or installing providers.
   * @returns Registered nodes and consumer-to-provider edges.
   * @example
   * ```typescript
   * import { createGesture } from 'one-touch'
   * const missing = createGesture().getDependencyGraph().edges.filter(edge => !edge.installed)
   * ```
   */
  getDependencyGraph():
    | {
        /**
         * Names in registration order, including isolated plugins.
         */
        readonly nodes: readonly P['name'][]
        /**
         * Required dependencies followed by optional dependencies for each consumer.
         */
        readonly edges: readonly DependencyEdge[]
      }
    | TAbsent
  /**
   * Inspect the last successful installation of a registered plugin.
   * Read fields defensively. Accessors, functions and binary views yield undefined.
   * @param name - Registered plugin name.
   * @returns Independent copies of the inputs and the resolved setup value.
   * @example
   * ```typescript
   * import { createGesture } from 'one-touch'
   * const settings = createGesture().getPluginOptions('pan').resolved
   * ```
   */
  getPluginOptions<Name extends P['name']>(
    name: Name,
  ): Settings<P>[Name] | TAbsent
}

/**
 * Copy enumerable data without executing accessors or exposing live references.
 * @param value - Value captured during installation or copied for a reader.
 * @param seen - Previously copied objects, including circular references.
 * @returns Detached data with functions, accessors and binary views replaced by undefined.
 */
function snapshot(
  value: unknown,
  seen = new WeakMap<object, object>(),
): unknown {
  const pending: { source: object; target: object }[] = []

  // Allocate before visiting children so cycles and deep graphs need no recursion.
  function copy(source: unknown): unknown {
    if (source === null || typeof source !== 'object') {
      return typeof source === 'function' ? undefined : source
    }

    if (ArrayBuffer.isView(source)) {
      return undefined
    }

    const previous = seen.get(source)

    if (previous) {
      return previous
    }

    const target: object = Array.isArray(source)
      ? Object.assign([], {
          length: source.length,
        })
      : {}

    seen.set(source, target)
    pending.push({
      source,
      target,
    })

    return target
  }

  const result = copy(value)

  for (let item = pending.pop(); item; item = pending.pop()) {
    const { source, target } = item

    for (const key of Reflect.ownKeys(source)) {
      const field = Object.getOwnPropertyDescriptor(source, key)

      if (field?.enumerable === true) {
        Object.defineProperty(target, key, {
          value: copy(field.value),
          enumerable: true,
          configurable: true,
          writable: true,
        })
      }
    }
  }

  return result
}

/**
 * Capture installation data before setup can mutate its options.
 * @param config - Effective settings and ordered registrations.
 * @param overrides - Explicit manager fields before merging inherited options.
 * @returns Installation helper and queries bound to this runtime.
 */
export function createInspection<
  TPlugins extends readonly PluginRegistration[],
>(
  config: { plugins: TPlugins; options?: object },
  overrides: object = config.options ?? {},
) {
  const { plugins, options = {} } = config
  const registry = validateRegistrations(plugins)

  for (const key of Object.keys(options)) {
    if (!registry.has(key)) {
      throw new Error(`Unknown gesture option: ${key}`)
    }
  }

  const edges = validateDependencies(plugins, registry)
  const inventory = snapshot(
    plugins.map(({ name, events, meta, protocol }) => ({
      name,
      events,
      meta,
      protocol,
    })),
  )
  const graph = {
    nodes: plugins.map(plugin => plugin.name),
    edges,
  }
  const settings = new Map<string, unknown>()

  const queries = {
    getPlugins: () => snapshot(inventory),
    getDependencyGraph: () => snapshot(graph),
    getPluginOptions(name: string) {
      if (!settings.has(name)) {
        throw new Error(`Unknown plugin: ${name}`)
      }

      return snapshot(settings.get(name))
    },
  }

  return {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Validation associates each snapshot with its unique registration name.
    ...(queries as PluginInspection<TPlugins[number]>),
    registry,
    overrides,
    resolve(plugin: PluginRegistration) {
      const seen = new WeakMap<object, object>()
      const inputs = {
        defaults: snapshot(plugin.defaults, seen),
        factory: snapshot(plugin.options, seen),
        overrides: snapshot(readOption(overrides, plugin.name), seen),
      }
      const resolved = resolveContextOptions(options, plugin)

      settings.set(plugin.name, {
        ...inputs,
        // A resolver can modify shared inputs before returning the setup value.
        resolved: snapshot(resolved, plugin.resolveOptions ? undefined : seen),
      })

      return resolved
    },
  }
}
