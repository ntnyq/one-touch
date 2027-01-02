import { PLUGIN_PROTOCOL } from '@one-touch/plugin'

/**
 * Explicitly tested protocol versions. Review the contract before adding another.
 */
export const SUPPORTED_PROTOCOLS = [
  1,
] as const satisfies readonly (typeof PLUGIN_PROTOCOL)[]

/**
 * Package release displayed in manager inventories, independent of protocol v1.
 */
export const PLUGIN_VERSION = '0.1.0'

/**
 * Default waiting time in milliseconds before a held press counts.
 */
export const DEFAULT_DELAY_MS = 100

/**
 * Additional points contributed by the optional provider.
 */
export const BONUS_POINTS = 1

// Check the runtime peer before definePlugin stamps its protocol on each registration.
if (!SUPPORTED_PROTOCOLS.includes(PLUGIN_PROTOCOL)) {
  throw new Error(
    `Unsupported OneTouch protocol ${PLUGIN_PROTOCOL}. Tested versions: ${SUPPORTED_PROTOCOLS.join(', ')}`,
  )
}
