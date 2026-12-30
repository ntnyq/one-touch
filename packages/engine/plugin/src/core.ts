import { PLUGIN_PROTOCOL } from './constants.ts'
import type {
  EventName,
  PluginDefinition,
  GesturePlugin,
  GesturePluginMap,
} from './types/plugin.ts'

/**
 * Attach the current protocol while preserving event literals.
 * @param definition - Registration metadata and per-instance factory.
 * @returns A reusable plugin.
 * @example
 * ```typescript
 * import { definePlugin } from 'one-touch/plugin'
 * const observer = definePlugin({ name: 'observer', events: [], setup: () => ({ onFrame: console.log }) })
 * ```
 */
export function definePlugin<
  const TName extends string,
  const E extends EventName
    & (TName extends keyof GesturePluginMap
      ? GesturePluginMap[TName]
      : EventName),
>(definition: PluginDefinition<TName, E>): GesturePlugin<TName, E> {
  return {
    ...definition,
    protocol: PLUGIN_PROTOCOL,
  }
}
