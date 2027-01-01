import { PLUGIN_PROTOCOL } from './constants.ts'
import type {
  EventName,
  PluginDefaults,
  MergedOptions,
  PluginDefinition,
  PluginDependency,
  GesturePlugin,
  GesturePluginMap,
  PluginOptions,
  GestureEventMap,
  GestureOptionsMap,
} from './types/plugin.ts'

/**
 * Declare a local payload without constructing a sample event.
 * @returns A type marker discarded when the event names are collected.
 * @example
 * ```typescript
 * import { event } from 'one-touch/plugin'
 * const events = { step: event<{ distance: number }>() }
 * ```
 */
export function event<Payload>() {
  return (payload: Payload) => payload
}

/**
 * Retain only extensions guaranteed by every setup result.
 */
type Extension<Hooks> = [Hooks] extends [{ extension: infer Value }]
  ? { extension: Value }
  : unknown

/**
 * Restrict registered names to their declared owners.
 */
type OwnedEvent<Name extends string> = Name extends keyof GesturePluginMap
  ? GesturePluginMap[Name]
  : string

/**
 * Infer payloads from an event dictionary and keep its types on the registration.
 * @param definition - Local declarations and per-manager setup.
 * @returns A registration with the protocol's ordered event name array.
 * @example
 * ```typescript
 * import { definePlugin, event } from 'one-touch/plugin'
 * const steps = definePlugin({ name: 'steps', events: { step: event<number>() },
 *   setup: ({ emit }) => ({ onStart: frame => emit('step', frame.center.x) }),
 * })
 * ```
 */
export function definePlugin<
  const Name extends string,
  Events extends Record<string, unknown>,
  Defaults extends PluginDefaults<Name> | undefined = undefined,
  Factory = never,
  Resolved = MergedOptions<
    Name,
    Defaults,
    PluginOptions<Name, Defaults, Factory>
  >,
  Hooks = unknown,
  const Requires extends readonly PluginDependency[] = readonly [],
  const Optional extends readonly PluginDependency[] = readonly [],
>(
  definition: Omit<
    PluginDefinition<
      Name,
      keyof Events & string,
      Defaults,
      Resolved,
      PluginOptions<Name, Defaults, Factory>,
      Events,
      Hooks,
      Requires,
      Optional
    >,
    'events' | 'options'
  > & {
    /**
     * Payload markers keyed by the public event names.
     */
    events: {
      [K in keyof Events]: K extends OwnedEvent<Name>
        ? ReturnType<typeof event<Events[K]>>
        : never
    }
    /**
     * Factory fields may add settings beyond the defaulted keys.
     */
    options?: Name extends keyof GestureOptionsMap
      ? GestureOptionsMap[Name]
      : Factory & (Defaults extends object ? Partial<Defaults> : unknown)
  },
): PluginDefinition<
  Name,
  keyof Events & string,
  Defaults,
  Resolved,
  PluginOptions<Name, Defaults, Factory>,
  Events,
  Extension<Hooks>,
  Requires,
  Optional
> & {
  /**
   * Same protocol as registrations declared with an event array.
   */
  readonly protocol: typeof PLUGIN_PROTOCOL
  /**
   * Compile-time payloads for the normalized event array.
   */
  readonly eventTypes?: Events
}
/**
 * Preserve registered event names from an array. Use an empty array for observers.
 * @param definition - Registration metadata and per-instance factory.
 * @returns A reusable plugin.
 * @example
 * ```typescript
 * import { definePlugin } from 'one-touch/plugin'
 * const observer = definePlugin({ name: 'observer', events: [], setup: () => ({ onFrame: console.log }) })
 * ```
 */
export function definePlugin<
  const Name extends string,
  const E extends EventName & OwnedEvent<Name>,
  Defaults extends PluginDefaults<Name> | undefined = undefined,
  Resolved = MergedOptions<Name, Defaults>,
  Hooks = unknown,
  const Requires extends readonly PluginDependency[] = readonly [],
  const Optional extends readonly PluginDependency[] = readonly [],
>(
  definition: PluginDefinition<
    Name,
    E,
    Defaults,
    Resolved,
    PluginOptions<Name, Defaults>,
    GestureEventMap,
    Hooks,
    Requires,
    Optional
  >,
): GesturePlugin<
  Name,
  E,
  Defaults,
  Resolved,
  Extension<Hooks>,
  Requires,
  Optional
>
/**
 * Normalize local declarations once, before manager validation and setup.
 * @param definition - Array or dictionary form accepted by the public overloads.
 * @returns The registration shared by every installation.
 * @example
 * ```typescript
 * import { definePlugin, event } from 'one-touch/plugin'
 * const steps = definePlugin({
 *   name: 'steps',
 *   events: { step: event<number>() },
 *   setup: ({ emit }) => ({ onStart: frame => emit('step', frame.center.x) }),
 * })
 * steps.events // ['step']
 * ```
 */
export function definePlugin(definition: { events: unknown }): object {
  const { events } = definition

  return {
    ...definition,
    events:
      events !== null && typeof events === 'object' && !Array.isArray(events)
        ? Object.keys(events)
        : events,
    protocol: PLUGIN_PROTOCOL,
  }
}
