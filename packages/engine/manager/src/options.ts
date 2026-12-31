import { RESERVED_OPTIONS, TAP_PLUGIN } from './constants.ts'
import type { ManagerOptions, PluginRegistration } from './types.ts'

/**
 * Session and adapter fields retain their meaning even for a matching plugin name.
 */
const RESERVED_KEYS = new Set<string>(Object.values(RESERVED_OPTIONS))

/**
 * Read a dynamic key without assuming it is present on every manager.
 * @param config - Current manager configuration.
 * @param key - Validated option name.
 * @returns The current override, if supplied.
 */
function read(config: object, key: string): unknown {
  return Reflect.get(config, key)
}

/**
 * Use the factory configuration when the top-level field is absent.
 * @param config - Current manager configuration.
 * @param plugin - Registration being installed.
 * @returns The complete configuration for this instance.
 */
function resolveOptions(config: object, plugin: PluginRegistration): unknown {
  const { name } = plugin

  if (!RESERVED_KEYS.has(name) && Object.hasOwn(config, name)) {
    return Reflect.get(config, name)
  }

  return plugin.options
}

/**
 * Prepare a replacement only after validating every key. Setup captures
 * options, so mutating the original configuration would leave stale hooks.
 * @param source - Current manager configuration.
 * @param patch - Changes keyed by registered recognizer.
 * @returns Updated settings, or undefined for a no-op.
 */
export function patchOptions<
  TPlugins extends readonly PluginRegistration[],
  TRaw,
>(source: ManagerOptions<TPlugins, TRaw>, patch: object) {
  const config = {
    ...source,
  }
  let hasChanges = false

  for (const key of Object.keys(patch)) {
    const isDoubleTap = key === RESERVED_OPTIONS.doubleTap
    const plugin = config.plugins.find(
      item => item.name === (isDoubleTap ? TAP_PLUGIN : key),
    )

    if (!plugin || (!isDoubleTap && RESERVED_KEYS.has(key))) {
      throw new Error(`Unknown gesture option: ${key}`)
    }

    const current: unknown = isDoubleTap
      ? (read(config, key)
        ?? (isRecord(plugin.options) ? plugin.options[key] : undefined))
      : resolveOptions(config, plugin)
    const next = mergeOption(current, Reflect.get(patch, key))

    if (!Object.is(current, next)) {
      Object.defineProperty(config, key, {
        value: next,
        enumerable: true,
        configurable: true,
      })
      hasChanges = true
    }
  }

  return hasChanges ? config : undefined
}

/**
 * Pass the separate double-tap override to its owning recognizer.
 * @param config - Current manager configuration.
 * @param plugin - Installed definition.
 * @returns Options exposed during setup.
 */
export function resolveContextOptions(
  config: object,
  plugin: PluginRegistration,
) {
  const options = resolveOptions(config, plugin)
  const doubleTap: unknown = Reflect.get(config, RESERVED_OPTIONS.doubleTap)

  if (plugin.name === TAP_PLUGIN && doubleTap !== undefined) {
    return {
      ...(isRecord(options) ? options : {}),
      doubleTap,
    }
  }

  return options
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
