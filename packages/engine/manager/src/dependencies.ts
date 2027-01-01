import { PHASE, REGISTRATION_ERROR } from './constants.ts'
import type { PluginDispatch } from './dispatch.ts'
import { rejectRegistration } from './registry.ts'
import type { ReportIssue } from './registry.ts'
import type { PluginDiagnostic, PluginRegistration } from './types.ts'

/**
 * A direct declaration retained in the validated dependency graph.
 */
export interface DependencyEdge {
  /**
   * Registration declaring the dependency.
   */
  readonly consumer: string
  /**
   * Requested plugin name, including absent optional providers.
   */
  readonly provider: string
  /**
   * Whether installation requires this provider.
   */
  readonly required: boolean
  /**
   * Whether the provider appears anywhere in the registration list.
   */
  readonly installed: boolean
}

/**
 * Read the name only from a string or a complete dependency reference.
 * @param dependency - Direct reference or name.
 * @returns Candidate name or the original invalid value for error reporting.
 */
function getDependencyName(dependency: unknown) {
  return typeof dependency === 'object'
    && dependency !== null
    && 'name' in dependency
    && Array.isArray(Reflect.get(dependency, 'events'))
    && typeof Reflect.get(dependency, 'setup') === 'function'
    ? dependency.name
    : dependency
}

/**
 * Exclude malformed, self-referencing or repeated providers from the graph.
 * @param key - Candidate provider name.
 * @param name - Consumer declaring the dependency.
 * @param seen - Earlier declarations in either dependency list.
 * @returns Whether the provider can be looked up by name.
 */
function isValidDependency(
  key: unknown,
  name: string,
  seen: ReadonlySet<string>,
): key is string {
  return (
    typeof key === 'string' && !!key.trim() && key !== name && !seen.has(key)
  )
}

/**
 * Preserve the rejected spelling when a dependency has a string name.
 * @param name - Consumer declaring the dependency.
 * @param key - Malformed or repeated provider.
 * @param seen - Earlier declarations in either dependency list.
 * @returns Failure without the list kind.
 */
function getDependencyError(
  name: string,
  key: unknown,
  seen: ReadonlySet<string>,
): PluginDiagnostic {
  return {
    code:
      typeof key === 'string' && seen.has(key)
        ? REGISTRATION_ERROR.duplicateDependency
        : REGISTRATION_ERROR.invalidDependency,
    message: `Invalid dependency for ${name}: ${String(key)}`,
    plugin: name,
    ...(typeof key === 'string' && {
      relatedPlugin: key,
    }),
  }
}

/**
 * Validate provider availability, order and identity in installation order.
 * @param edge - Direct declaration being checked.
 * @param dependency - Original name or reference.
 * @param earlier - Registrations preceding this consumer.
 * @param report - Handler for an unavailable or mismatched provider.
 */
function checkProvider(
  edge: DependencyEdge,
  dependency: unknown,
  earlier: ReadonlyMap<string, PluginRegistration>,
  report: ReportIssue,
) {
  const { consumer: plugin, provider: relatedPlugin, required } = edge

  if (!edge.installed) {
    if (required) {
      report({
        code: REGISTRATION_ERROR.missingDependency,
        message: `Missing dependency for ${plugin}: ${relatedPlugin}`,
        plugin,
        relatedPlugin,
        required,
      })
    }
  } else if (!earlier.has(relatedPlugin)) {
    report({
      code: REGISTRATION_ERROR.dependencyOrder,
      message: `Install ${relatedPlugin} before ${plugin} (out of order or circular dependency)`,
      plugin,
      relatedPlugin,
      required,
    })
  } else if (
    typeof dependency !== 'string'
    && earlier.get(relatedPlugin) !== dependency
  ) {
    report({
      code: REGISTRATION_ERROR.dependencyMismatch,
      message: `Mismatched dependency for ${plugin}: ${relatedPlugin}`,
      plugin,
      relatedPlugin,
      required,
    })
  }
}

/**
 * Require earlier providers so setup can read extensions without reordering frames.
 * @param plugins - Unique registrations in dispatch order.
 * @param registry - All names, including providers declared too late.
 * @param report - Collect failures or reject the first invalid dependency.
 * @returns Direct edges in consumer and declaration order.
 */
export function validateDependencies(
  plugins: readonly PluginRegistration[],
  registry: ReadonlyMap<string, Set<string>>,
  report: ReportIssue = rejectRegistration,
) {
  const edges: DependencyEdge[] = []
  const earlier = new Map<string, PluginRegistration>()

  for (const plugin of plugins) {
    const { name } = plugin
    const seen = new Set<string>()

    validateList(plugin.requires, true)
    validateList(plugin.optional, false)
    earlier.set(name, plugin)

    function validateList(
      dependencies: PluginRegistration['requires'],
      required: boolean,
    ) {
      if (dependencies === undefined) {
        return
      }

      if (!Array.isArray(dependencies)) {
        report({
          code: REGISTRATION_ERROR.invalidDependencies,
          message: `Invalid dependencies: ${name}`,
          plugin: name,
          required,
        })

        return
      }

      for (const dependency of dependencies) {
        const key = getDependencyName(dependency)

        if (!isValidDependency(key, name, seen)) {
          report({
            ...getDependencyError(name, key, seen),
            required,
          })
          continue
        }

        seen.add(key)
        const edge = {
          consumer: name,
          provider: key,
          required,
          installed: registry.has(key),
        }

        edges.push(edge)
        checkProvider(edge, dependency, earlier, report)
      }
    }
  }

  return edges
}

/**
 * Preserve the unsubscribe contract when an optional provider is absent.
 */
function stopAbsentSubscription() {}

/**
 * Restrict extension reads and event delivery to direct providers.
 * @param plugin - Validated consumer.
 * @param lifecycle - Consumer eligibility and disposal.
 * @param runtime - Installation-local services, isolated during replacement.
 * @returns Services for the consumer's setup context.
 */
export function createDependencyContext<TRaw>(
  plugin: PluginRegistration,
  lifecycle: PluginDispatch<TRaw>,
  runtime: {
    extensions: object
    registry: ReadonlyMap<string, Set<string>>
    subscriptions: Map<string, Set<(data: unknown) => void>>
  },
) {
  const { extensions, registry, subscriptions } = runtime
  const dependencies = resolveProviders(plugin, registry)

  return {
    getExtension(key: string): unknown {
      if (
        !registry.has(key)
        && dependencies.providers?.includes(key) === true
      ) {
        return undefined
      }

      if (
        dependencies.providers?.includes(key) !== true
        || !Object.hasOwn(extensions, key)
      ) {
        throw new Error(`${plugin.name} cannot access extension ${key}`)
      }

      return Reflect.get(extensions, key)
    },
    subscribe(key: string, listener: (data: unknown) => void) {
      const owned =
        dependencies.providers?.some(
          owner => registry.get(owner)?.has(key) === true,
        ) === true

      // An absent provider must never receive events from a different owner.
      if (
        !owned
        && typeof listener === 'function'
        && dependencies.isAbsentEvent(key) === true
      ) {
        lifecycle.registerSubscription(stopAbsentSubscription)

        return stopAbsentSubscription
      }

      if (!owned || typeof listener !== 'function') {
        throw new Error(`${plugin.name} cannot subscribe to ${key}`)
      }

      const listeners =
        subscriptions.get(key) ?? new Set<(data: unknown) => void>()
      const invoke = createListener(lifecycle, listener)
      const stop = () => {
        listeners.delete(invoke)
      }

      lifecycle.registerSubscription(stop)
      listeners.add(invoke)
      subscriptions.set(key, listeners)

      return stop
    },
  }
}

/**
 * Keep absent references for checking event names without subscribing.
 * @param plugin - Validated consumer.
 * @param registry - Installed providers and events.
 * @returns Direct names and missing optional references.
 */
function resolveProviders(
  plugin: PluginRegistration,
  registry: ReadonlyMap<string, Set<string>>,
) {
  const dependencies = plugin.optional
    ? [...(plugin.requires ?? []), ...plugin.optional]
    : plugin.requires
  const providers = dependencies?.map(item =>
    typeof item === 'string' ? item : item.name,
  )
  const absent = plugin.optional?.filter(
    item => !registry.has(typeof item === 'string' ? item : item.name),
  )

  return {
    providers,
    isAbsentEvent(key: string) {
      return absent?.some(item =>
        typeof item === 'string'
          ? // Module augmentation may assign a different event name to a named provider.
            item === key
            || ![...registry.values()].some(events => events.has(key))
          : item.events.includes(key),
      )
    },
  }
}

/**
 * Time accepted dependency deliveries inside the emitting hook.
 * @param lifecycle - Consumer dispatch and timing state.
 * @param listener - Consumer callback.
 * @returns A listener guarded by the current arbitration state.
 */
function createListener<TRaw>(
  lifecycle: PluginDispatch<TRaw>,
  listener: (data: unknown) => void,
) {
  return (data: unknown) => {
    if (!lifecycle.acceptsFrame()) {
      return
    }

    if (lifecycle.measure) {
      lifecycle.measure(PHASE.subscription, () => listener(data))
    } else {
      listener(data)
    }
  }
}
