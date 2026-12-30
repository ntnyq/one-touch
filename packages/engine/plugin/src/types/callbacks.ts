import type { CALLBACK_PREFIX } from '../constants.ts'

/**
 * Callback option corresponding to a plugin event key.
 * @template K - Event name before capitalization.
 */
export type CallbackName<K extends string> =
  `${typeof CALLBACK_PREFIX}${Capitalize<K>}`

/**
 * Derive the callback spelling used by createGesture.
 */
export type GestureCallbacks<Events> = {
  [K in keyof Events & string as CallbackName<K>]?: (event: Events[K]) => void
}
