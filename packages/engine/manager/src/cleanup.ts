import type { PluginHooks } from '@one-touch/plugin'

/**
 * Continue after failures so every plugin can release resources.
 * @param hooks - Installed hooks in registration order.
 * @param shouldDestroy - Reverse the order for destruction.
 * @returns Errors in cleanup order.
 */
export function cleanupHooks<TRaw>(
  hooks: readonly PluginHooks<TRaw>[],
  shouldDestroy: boolean,
) {
  const errors: unknown[] = []

  for (let i = 0; i < hooks.length; i++) {
    const hook = hooks[shouldDestroy ? hooks.length - 1 - i : i]

    if (!hook) {
      continue
    }

    try {
      if (shouldDestroy) {
        hook.destroy?.()
      } else {
        hook.reset?.()
      }
    } catch (error) {
      errors.push(error)
    }
  }

  return errors
}
