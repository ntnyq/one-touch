import { CALLBACK_PREFIX, PLUGIN_PROTOCOL } from '@one-touch/plugin'
import { REGISTRATION_ERROR, RESERVED_OPTIONS } from './constants.ts'
import type { PluginDiagnostic, PluginRegistration } from './types.ts'

/**
 * Registration checks either stop installation or collect diagnostics.
 */
export type ReportIssue = (issue: PluginDiagnostic) => void

/**
 * Preserve the manager's first error, including the dependency list TypeError.
 * @param issue - Failure encountered in installation order.
 */
export function rejectRegistration(issue: PluginDiagnostic): never {
  if (issue.code === REGISTRATION_ERROR.invalidDependencies) {
    throw new TypeError(issue.message)
  }

  throw new Error(issue.message)
}

/**
 * Check versions from JavaScript and separately built packages.
 * @param version - Protocol reported by a runtime plugin.
 * @returns Whether this manager understands the version.
 */
function isCompatibleProtocol(version: unknown) {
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
 * @param report - Collect failures or reject the first invalid declaration.
 * @param positions - Optional registration positions for diagnostic lookups.
 * @returns Registered events grouped by owner.
 */
export function validateRegistrations(
  plugins: readonly PluginRegistration[],
  report: ReportIssue = rejectRegistration,
  positions?: Map<string, number>,
) {
  const ownerByCallback = new Map<string, string>()
  const registry = new Map<string, Set<string>>()

  for (const [pluginIndex, plugin] of plugins.entries()) {
    const { protocol, name, events } = plugin

    if (!isCompatibleProtocol(protocol)) {
      report({
        code: REGISTRATION_ERROR.protocol,
        message: `${name}: protocol ${String(protocol)}, expected ${String(PLUGIN_PROTOCOL)}`,
        plugin: name,
        pluginIndex,
      })
      continue
    }

    const duplicate = registry.has(name)

    if (duplicate || !isValidPlugin(name, events, plugin)) {
      report({
        code: duplicate
          ? REGISTRATION_ERROR.duplicatePlugin
          : REGISTRATION_ERROR.invalidPlugin,
        message: `Invalid or duplicate plugin: ${name}`,
        pluginIndex,
        ...(typeof name === 'string' && {
          plugin: name,
        }),
        ...(duplicate && {
          relatedPlugin: name,
          key: name,
        }),
      })
      continue
    }

    positions?.set(name, pluginIndex)
    validatePluginEvents(
      {
        name,
        events,
      },
      registry,
      ownerByCallback,
      report,
    )
  }

  return registry
}

/**
 * Validate event ownership, including the generated callback spelling.
 * @param plugin - Name and event list read during descriptor validation.
 * @param registry - Event names by owner, including earlier keys in this declaration.
 * @param ownerByCallback - Generated callback names already claimed.
 * @param report - Handler for invalid declarations.
 */
function validatePluginEvents(
  plugin: Pick<PluginRegistration, 'name' | 'events'>,
  registry: Map<string, Set<string>>,
  ownerByCallback: Map<string, string>,
  report: ReportIssue,
) {
  const { name, events } = plugin
  const keys = new Set<string>()

  registry.set(name, keys)

  for (const key of events) {
    const callback = typeof key === 'string' ? getCallbackName(key) : ''
    const owner = ownerByCallback.get(callback)
    const code = getEventError(callback, key, owner, registry)

    if (code) {
      report({
        code,
        message: `Invalid or duplicate event ${key}: ${name}, ${owner}`,
        plugin: name,
        ...(owner !== undefined && {
          relatedPlugin: owner,
        }),
        ...(callback && {
          key:
            code === REGISTRATION_ERROR.duplicateEvent || !key ? key : callback,
        }),
      })
      continue
    }

    ownerByCallback.set(callback, name)
    keys.add(key)
  }
}

/**
 * Distinguish an event declared twice from different spellings of one callback.
 * @param callback - Generated option key or an empty string for a non-string event.
 * @param key - Declared event name.
 * @param owner - First plugin declaring the callback.
 * @param registry - Original event names grouped by owner.
 * @returns Diagnostic category, or undefined for an available key.
 */
function getEventError(
  callback: string,
  key: string,
  owner: string | undefined,
  registry: ReadonlyMap<string, Set<string>>,
) {
  if (!callback || !key) {
    return REGISTRATION_ERROR.invalidEvent
  }

  if (callback === RESERVED_OPTIONS.onInput) {
    return REGISTRATION_ERROR.reservedCallback
  }

  if (owner === undefined) {
    return undefined
  }

  return registry.get(owner)?.has(key) === true
    ? REGISTRATION_ERROR.duplicateEvent
    : REGISTRATION_ERROR.callbackConflict
}

/**
 * Check the definition and optional filters without calling plugin code.
 * @param name - Candidate registration key.
 * @param events - Event list from the descriptor.
 * @param plugin - Setup, settings and filter functions to check.
 * @returns Whether the manager can inspect the plugin's event list.
 */
function isValidPlugin(
  name: unknown,
  events: unknown,
  { setup, enabled, apply, mergeOptions, resolveOptions }: PluginRegistration,
) {
  return (
    typeof name === 'string'
    && !!name.trim()
    && typeof setup === 'function'
    && (enabled === undefined
      || typeof enabled === 'boolean'
      || typeof enabled === 'function')
    && [apply, mergeOptions, resolveOptions].every(
      hook => hook === undefined || typeof hook === 'function',
    )
    && Array.isArray(events)
  )
}
