import type { PluginHooks } from '@one-touch/plugin'

/**
 * Continue after failures so every plugin can release resources.
 * @param hooks - Installed hooks in registration order.
 * @param shouldDestroy - Reverse the order for destruction.
 * @param errors - Append hook failures after any timer cancellation failures.
 */
export function cleanupHooks<TRaw>(
  hooks: readonly PluginHooks<TRaw>[],
  shouldDestroy: boolean,
  errors: unknown[],
) {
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
}

/**
 * Record cleanup failures in execution order without skipping later work.
 * @param run - Timer cancellation or trace callback.
 * @param errors - Failures already encountered during this cleanup.
 */
export function attemptCleanup(run: () => void, errors: unknown[]) {
  try {
    run()
  } catch (error) {
    errors.push(error)
  }
}
