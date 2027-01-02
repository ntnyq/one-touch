import type { BuiltinOptions } from '@one-touch/plugin'
import type { BindingSettings } from './types.ts'

/**
 * Distinguish plain field counts from numeric plugin options such as zero.
 */
const FIELD_LIST = Symbol('fields')

/**
 * Preset fields consumed by createDefaultPlugins. Browser policies and
 * callback identities are tracked independently by the binding.
 */
const BUILTIN_KEYS = new Set<string>([
  'tap',
  'doubleTap',
  'longPress',
  'pan',
  'swipe',
  'pinch',
  'rotate',
  'twoFingerPan',
  'transform',
] satisfies (keyof BuiltinOptions)[])

/**
 * Omission selects every factory, including multiTouch without a settings shortcut.
 */
const DEFAULT_SELECTION = [
  ...Array.from(BUILTIN_KEYS).filter(key => key !== 'doubleTap'),
  'multiTouch',
]

DEFAULT_SELECTION.sort()

/**
 * Sort only fresh key arrays. Keep plugin and composition sequences intact
 * and support hosts without Array.prototype.toSorted.
 * @param source - Settings object owned by the caller.
 * @returns Stable key order for shallow snapshot comparisons.
 */
function getSortedKeys(source: object) {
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
 * @param tap - Compare the pair limits of an explicit tap registration by value.
 * @param object - One recognizer's options.
 * @returns Ordered field names and values.
 */
function collectFields(object: object, tap = false) {
  const values: unknown[] = []

  for (const field of getSortedKeys(object)) {
    const value: unknown = Reflect.get(object, field)

    if (tap && field === 'doubleTap' && isPlainObject(value)) {
      const limits = collectFields(value)

      values.push(field, FIELD_LIST, limits.length, ...limits)
    } else if (value !== undefined) {
      values.push(field, value)
    }
  }

  return values
}

/**
 * Compare plain options by field and other plugin objects by reference.
 * @param source - Settings keyed by plugin name.
 * @param keys - Preset shortcut keys or own keys from the override map.
 * @returns Comparable keys and values without callback identities.
 */
function createSnapshot(source: object, keys: readonly string[]) {
  const values: unknown[] = []

  for (const key of keys) {
    const value: unknown = Reflect.get(source, key)

    if (isPlainObject(value)) {
      const entries = collectFields(value, key === 'tap')

      values.push(key, FIELD_LIST, entries.length, ...entries)
    } else {
      values.push(key, value)
    }
  }

  return values
}

/**
 * Track additions on reactive hosts while ignoring inherited configuration.
 * @param source - Current binding options.
 * @returns The caller's own settings map or an empty map when omitted.
 */
function getPluginSettings<TRaw>(source: BindingSettings<TRaw>) {
  const settings: unknown =
    'options' in source && Object.hasOwn(source, 'options')
      ? source.options
      : undefined

  if (settings === undefined) {
    return {}
  }

  if (
    settings === null
    || typeof settings !== 'object'
    || Array.isArray(settings)
  ) {
    throw new TypeError('Expected a plugin settings map')
  }

  return settings
}

/**
 * Compare selected names by membership, including in-place reactive edits.
 * @param only - Current built-in selection, or undefined for the complete preset.
 * @returns The size and sorted names, treating omission as the complete preset.
 */
function snapshotSelection(only: unknown): readonly unknown[] {
  if (only === undefined) {
    return [DEFAULT_SELECTION.length, ...DEFAULT_SELECTION]
  }

  if (!Array.isArray(only)) {
    throw new TypeError('Expected only to be an array of recognizer names')
  }

  const values: readonly unknown[] = only

  if (!values.every(name => typeof name === 'string')) {
    throw new TypeError('Expected recognizer names to be strings')
  }

  const names = values.slice()

  names.sort()

  return [names.length, ...names]
}

/**
 * Capture thresholds and rules independently of callback identities.
 * @param options - Current component props.
 * @param preset - Include shortcuts only for bindings using the default preset.
 * @returns The inspected settings and comparison snapshot for the same update.
 */
export function collectSettings<TRaw>(
  options: BindingSettings<TRaw>,
  preset: boolean,
) {
  const { plugins, rules, clock, trace, lifecycleNow } = options
  const settings = getPluginSettings(options)
  const values: unknown[] = [
    options.mapPoint,
    options.pointerCancel,
    clock,
    !!trace,
    lifecycleNow,
    ...snapshotSelection(preset ? options.only : undefined),
    ...(plugins ?? []),
  ]

  for (const rule of rules ?? []) {
    values.push(rule.mode, rule.names.length, ...rule.names)
  }

  // Enumerating own keys lets reactive hosts track added and removed shortcuts.
  const shortcuts = preset
    ? createSnapshot(
        options,
        getSortedKeys(options).filter(key => BUILTIN_KEYS.has(key)),
      )
    : []

  return {
    settings,
    snapshot: [
      ...values,
      shortcuts.length,
      ...shortcuts,
      ...createSnapshot(settings, getSortedKeys(settings)),
    ],
  }
}
