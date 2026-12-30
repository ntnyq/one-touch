import { CALLBACK_PREFIX, PLUGIN_PROTOCOL } from '@one-touch/plugin'
import { RESERVED_OPTIONS } from './constants.ts'
import type { PluginRegistration } from './types.ts'

/**
 * Check versions from JavaScript and separately built packages.
 * @param version - Protocol reported by a runtime plugin.
 * @returns Whether this manager understands the version.
 */
function isCompatible(version: unknown) {
  return version === PLUGIN_PROTOCOL
}

/**
 * Match the public Capitalize mapping.
 * @param key - Event name.
 * @returns Corresponding option key.
 */
export function getCallbackName(key: string) {
  return `${CALLBACK_PREFIX}${key.charAt(0).toUpperCase()}${key.slice(1)}`
}

/**
 * Check the complete batch before any plugin acquires resources.
 * @param plugins - Ordered definitions.
 * @returns Registered names mapped to their owned events.
 */
export function validate(plugins: readonly PluginRegistration[]) {
  const ownerByCallback = new Map<string, string>()
  const registry = new Map<string, Set<string>>()

  for (const { protocol, name, events, setup } of plugins) {
    if (!isCompatible(protocol)) {
      throw new Error(
        `${name}: protocol ${String(protocol)}, expected ${String(PLUGIN_PROTOCOL)}`,
      )
    }

    if (
      typeof name !== 'string'
      || !name.trim()
      || registry.has(name)
      || typeof setup !== 'function'
      || !Array.isArray(events)
    ) {
      throw new Error(`Invalid or duplicate plugin: ${name}`)
    }

    registry.set(name, validateEvents(name, events, ownerByCallback))
  }

  validateNames(registry, ownerByCallback)

  return registry
}

/**
 * A later event can shadow an earlier plugin configuration key.
 * @param registry - Complete plugin list.
 * @param ownerByCallback - Generated callback names and their owners.
 */
function validateNames(
  registry: ReadonlyMap<string, Set<string>>,
  ownerByCallback: ReadonlyMap<string, string>,
) {
  for (const name of registry.keys()) {
    if (ownerByCallback.has(name)) {
      throw new Error(`Plugin name conflicts with option: ${name}`)
    }
  }
}

/**
 * Validate event ownership, including the generated callback spelling.
 * @param name - Plugin under inspection.
 * @param events - Declared keys.
 * @param ownerByCallback - Callback names already claimed.
 * @returns The plugin's event set.
 */
function validateEvents(
  name: string,
  events: readonly string[],
  ownerByCallback: Map<string, string>,
) {
  const keys = new Set<string>()

  for (const key of events) {
    const callback = typeof key === 'string' ? getCallbackName(key) : ''

    if (
      typeof key !== 'string'
      || !key
      || callback === RESERVED_OPTIONS.onInput
      || ownerByCallback.has(callback)
    ) {
      throw new Error(
        `Invalid or duplicate event ${key}: ${name}, ${ownerByCallback.get(callback)}`,
      )
    }

    ownerByCallback.set(callback, name)
    keys.add(key)
  }

  return keys
}
