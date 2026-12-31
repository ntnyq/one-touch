import type { PluginRegistration } from '@one-touch/manager'
import type { BindingSettings } from './types.ts'

/**
 * Distinguish plain field counts from numeric plugin options such as zero.
 */
const FIELD_LIST = Symbol('fields')

/**
 * Sort only fresh key arrays. Keep plugin and composition sequences intact
 * and support hosts without Array.prototype.toSorted.
 * @param source - Settings object owned by the caller.
 * @returns Stable key order for shallow snapshot comparisons.
 */
function sortedKeys(source: object) {
  const keys = Object.keys(source)

  keys.sort()

  return keys
}

/**
 * Check whether enumerable fields describe the option value. Collections and
 * class instances can store state outside those fields.
 * @param value - Top-level option supplied by the caller.
 * @returns Whether to compare the option by its first-level fields.
 */
function isPlainObject(value: unknown): value is object {
  if (value === null || typeof value !== 'object') {
    return false
  }

  const prototype = Reflect.getPrototypeOf(value)

  return prototype === null || prototype === Object.prototype
}

/**
 * Snapshot plain options without traversing nested application data.
 * @param object - One recognizer's options.
 * @returns Ordered field names and values.
 */
function collectFields(object: object) {
  const values: unknown[] = []

  for (const field of sortedKeys(object)) {
    const value: unknown = Reflect.get(object, field)

    if (value !== undefined) {
      values.push(field, value)
    }
  }

  return values
}

/**
 * Forward the registered fields without installing render-time callbacks.
 * @param options - Props passed by a framework adapter.
 * @param plugins - Preset and additional registrations.
 * @returns Plugin configuration keyed by registration name.
 */
export function getPluginOptions(
  options: object,
  plugins: readonly PluginRegistration[],
): Record<string, unknown> {
  return Object.fromEntries(
    plugins
      .filter(({ name }) => Object.hasOwn(options, name))
      .map(({ name }) => [name, Reflect.get(options, name) as unknown]),
  )
}

/**
 * Compare plain options by field and other plugin objects by reference.
 * @param source - Top-level gesture settings.
 * @param names - Registered plugins whose options may have any value.
 * @returns Comparable keys and values without callback identities.
 */
function createSnapshot(source: object, names: ReadonlySet<string>) {
  const values: unknown[] = []

  for (const key of sortedKeys(source)) {
    const value: unknown = Reflect.get(source, key)

    if (isPlainObject(value)) {
      const entries = collectFields(value)

      values.push(key, FIELD_LIST, entries.length, ...entries)
    } else if (names.has(key)) {
      values.push(key, value)
    }
  }

  return values
}

/**
 * Capture thresholds and rules independently of callback identities.
 * @param options - Current component props.
 * @returns Comparable values. Plugin definitions are compared by identity.
 */
export function collectSettings<TRaw>(options: BindingSettings<TRaw>) {
  const { plugins, rules, clock, trace, ...preset } = options
  const names = new Set(plugins?.map(plugin => plugin.name))
  const values: unknown[] = [
    options.mapPoint,
    clock,
    !!trace,
    ...(plugins ?? []),
  ]

  for (const rule of rules ?? []) {
    values.push(rule.mode, rule.names.length, ...rule.names)
  }

  return [...values, ...createSnapshot(preset, names)]
}
