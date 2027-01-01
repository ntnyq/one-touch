import type { ManagerOptions, PluginRegistration } from './types.ts'

/**
 * Capture registrations and own overrides before setup so later edits by the
 * caller cannot change the base of an update or a query.
 * @param config - Settings and host controls for this installation.
 * @returns A shallow copy that retains opaque plugin values by identity.
 */
export function copyManagerConfig<
  T extends readonly PluginRegistration[],
  TRaw,
>(config: ManagerOptions<T, TRaw>): ManagerOptions<T, TRaw> {
  const copy = {
    ...config,
  }
  const { options = {} } = copy

  assertSettingsMap(options)

  return {
    ...copy,
    plugins: [...copy.plugins],
    options: {
      ...options,
    },
  }
}

/**
 * Reject malformed maps before empty inputs can be treated as no-op patches.
 * @param input - Initial settings or a runtime update.
 */
function assertSettingsMap(input: unknown) {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('Expected a plugin settings map')
  }
}

/**
 * Read a dynamic key without assuming it is present on every manager.
 * @param config - Settings keyed by installed plugin name.
 * @param key - Validated option name.
 * @returns The current override, if supplied.
 */
export function readOption(config: object, key: string): unknown {
  return Object.hasOwn(config, key) ? Reflect.get(config, key) : undefined
}

/**
 * Merge declared defaults by field and preserve legacy replacement otherwise.
 * @param config - Settings keyed by installed plugin name.
 * @param plugin - Registration being installed.
 * @returns The complete configuration for this instance.
 */
function resolveOptions(config: object, plugin: PluginRegistration): unknown {
  const { name } = plugin

  const hasOverride = Object.hasOwn(config, name)
  const override: unknown = hasOverride ? Reflect.get(config, name) : undefined

  if (plugin.defaults === undefined) {
    return hasOverride ? override : plugin.options
  }

  if (plugin.mergeOptions) {
    const factory = mergeLayer(
      plugin,
      plugin.defaults,
      mergeSettings(plugin.options),
    )

    return mergeLayer(plugin, factory, mergeSettings(override))
  }

  return mergeSettings(plugin.defaults, plugin.options, override)
}

/**
 * Use the same field semantics for effective settings and explicit overrides.
 * @param plugin - Registration owning these fields.
 * @param current - Accumulated settings in this layer.
 * @param patch - Fields provided by the caller.
 * @returns Combined settings, retaining the reference for equivalent values.
 */
function mergeLayer(
  plugin: PluginRegistration,
  current: unknown,
  patch: unknown,
) {
  if (!plugin.mergeOptions || current === undefined) {
    return mergeOption(current, patch)
  }

  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Both values belong to the same checked registration.
  return plugin.mergeOptions(current as never, patch as never)
}

/**
 * Skip omitted optional fields while preserving zero, false and nested references.
 * @param layers - Plain settings in increasing precedence.
 * @returns Fresh top-level settings for one installation.
 */
function mergeSettings(...layers: unknown[]) {
  return Object.fromEntries(
    layers
      .filter(isRecord)
      .flatMap(layer =>
        Object.entries(layer).filter(([, value]) => value !== undefined),
      ),
  )
}

/**
 * Prepare a replacement only after validating every key. Setup captures
 * options, so mutating the original configuration would leave stale hooks.
 * @param source - Settings keyed by installed plugin name.
 * @param patch - Changes keyed by registered recognizer.
 * @param overrides - Explicit manager fields before the patch.
 * @returns Effective settings and explicit overrides, or undefined for a no-op.
 */
export function patchOptions<
  TPlugins extends readonly PluginRegistration[],
  TRaw,
>(source: ManagerOptions<TPlugins, TRaw>, patch: object, overrides: object) {
  assertSettingsMap(patch)
  const changes = new Map<string, unknown>()

  const options = {
    ...source.options,
  }

  for (const key of Object.keys(patch)) {
    const plugin = source.plugins.find(item => item.name === key)

    if (!plugin) {
      throw new Error(`Unknown gesture option: ${key}`)
    }

    const current = resolveOptions(options, plugin)
    const change = readOption(patch, key)
    const fields =
      plugin.defaults === undefined ? change : mergeSettings(change)
    const next = mergeLayer(plugin, current, fields)

    if (!Object.is(current, next)) {
      Object.defineProperty(options, key, {
        value: next,
        enumerable: true,
        configurable: true,
      })
      // Effective settings can include inherited defaults and factory fields.
      changes.set(key, mergeLayer(plugin, readOption(overrides, key), fields))
    }
  }

  return changes.size
    ? {
        config: {
          ...source,
          options,
        },
        overrides: {
          ...overrides,
          ...Object.fromEntries(changes),
        },
      }
    : undefined
}

/**
 * Resolve a plugin's configuration before setup.
 * @param config - Settings keyed by installed plugin name.
 * @param plugin - Installed definition.
 * @returns Options exposed during setup.
 */
export function resolveContextOptions(
  config: object,
  plugin: PluginRegistration,
) {
  const options = resolveOptions(config, plugin)

  if (!plugin.resolveOptions) {
    return options
  }

  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Registration erases the option type checked by definePlugin for this resolver.
  return plugin.resolveOptions(options as never)
}

/**
 * Only merge plain settings objects. Preserve opaque plugin values by identity.
 * @param value - Plugin option value.
 * @returns Whether fields can be merged independently.
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object') {
    return false
  }

  const prototype = Reflect.getPrototypeOf(value)

  return prototype === null || prototype === Object.prototype
}

/**
 * Keep the original reference for unchanged fields to avoid interrupting input.
 * @param current - Effective settings including factory defaults.
 * @param patch - Supplied fields or replacement value.
 * @returns Options for the next installation.
 */
function mergeOption(current: unknown, patch: unknown) {
  if (!isRecord(patch) || (current !== undefined && !isRecord(current))) {
    return patch
  }

  const fields = current ?? {}

  return Object.keys(patch).some(key => !Object.is(fields[key], patch[key]))
    ? {
        ...fields,
        ...patch,
      }
    : current
}

/**
 * Narrow a callback read from a computed option key.
 * @param value - Runtime option.
 * @returns Whether the value is callable.
 */
export function isListener(value: unknown): value is (data: unknown) => void {
  return typeof value === 'function'
}
