import type { PluginRegistration } from '@one-touch/manager'
import type { UseGestureOptions } from './types.ts'

/**
 * Snapshot primitive settings. Plugin overrides may contain arbitrary objects,
 * so compare their first-level fields without traversing application data.
 * @param object - One recognizer's options.
 * @returns Ordered field names and values.
 */
function collectFields(object: object) {
  const values: unknown[] = []

  for (const field of Object.keys(object)) {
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
 * Compare object fields and primitive plugin values across renders.
 * @param source - Top-level gesture settings.
 * @param names - Registered custom plugins that may accept primitive values.
 * @returns Comparable keys and values without callback identities.
 */
function createSnapshot(source: object, names: ReadonlySet<string>) {
  const values: unknown[] = []

  for (const key of Object.keys(source)) {
    const value: unknown = Reflect.get(source, key)

    if (value !== null && typeof value === 'object') {
      const entries = collectFields(value)

      values.push(key, entries.length, ...entries)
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
export function collectSettings<
  TRaw,
  TPlugins extends readonly PluginRegistration[],
>(options: UseGestureOptions<TRaw, TPlugins> | UseGestureOptions<TRaw>) {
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
