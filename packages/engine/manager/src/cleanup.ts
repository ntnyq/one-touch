import type { PluginHooks } from '@one-touch/plugin'
import { PHASE } from './constants.ts'
import type { Measure } from './timing.ts'
import type { PluginRegistration } from './types.ts'

/**
 * Input handlers accepted from JavaScript plugins at installation.
 */
const INPUT_HOOKS = [
  PHASE.onFrame,
  PHASE.onStart,
  PHASE.onMove,
  PHASE.onEnd,
  PHASE.onCancel,
] as const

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

/**
 * Own cleanup registrations before setup returns so partial installations can unwind.
 */
export class PluginLifecycle<TRaw> {
  /**
   * Returned hooks are available only after successful setup.
   */
  hooks?: PluginHooks<TRaw>
  /**
   * Per-registration timing enabled only when both trace and clock are supplied.
   */
  measure?: Measure | undefined
  /**
   * Input wrappers installed only for timed registrations.
   */
  protected timedInputs?: PluginHooks<TRaw>
  /**
   * Session callbacks survive repeated resets.
   */
  private readonly resets: (() => void)[] = []
  /**
   * Resource releases run in reverse acquisition order.
   */
  private readonly disposals: (() => void)[] = []
  /**
   * Close registration even if setup throws and the context escapes.
   */
  private isInstalling = false
  /**
   * A dependency listener can be the only input source for a derived plugin.
   */
  private hasSubscription = false

  /**
   * Track the subscription as both an input source and a disposable resource.
   * @param stop - Idempotent unsubscribe function.
   */
  registerSubscription(stop: () => void) {
    this.onDispose(stop)
    this.hasSubscription = true
  }

  /**
   * Accept registrations only while the plugin synchronously creates its hooks.
   * @param plugin - Definition validated by the manager.
   * @param context - Services and resolved settings for this definition.
   * @returns The installed hooks, including any extension.
   */
  install(plugin: PluginRegistration, context: object) {
    const { measure } = this

    if (!measure) {
      return this.setup(plugin, context)
    }

    return measure(PHASE.setup, () => this.setup(plugin, context))
  }

  /**
   * Validate the hook set while the installation owns cleanup registration.
   * @param plugin - Current registration.
   * @param context - Services for this installation.
   * @returns Hooks with the original receiver and extension.
   */
  private setup(plugin: PluginRegistration, context: object) {
    this.isInstalling = true

    try {
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Each context is built for the matching definition.
      this.hooks = plugin.setup(context as never)

      const { measure, hooks } = this
      let hasHandler = false

      for (const key of INPUT_HOOKS) {
        const handler = hooks[key]

        if (handler === undefined) {
          continue
        }

        if (typeof handler !== 'function') {
          throw new TypeError(`Invalid ${key}: ${plugin.name}`)
        }

        if (measure) {
          this.timedInputs ??= {}
          this.timedInputs[key] = frame =>
            measure(key, () => hooks[key]?.(frame))
        }

        hasHandler = true
      }

      if (
        !hasHandler
        && !this.hasSubscription
        && !('extension' in this.hooks)
      ) {
        throw new TypeError(`Missing input hook: ${plugin.name}`)
      }

      return hooks
    } finally {
      this.isInstalling = false
    }
  }

  /**
   * Reject late registrations and invalid cleanup functions at their source.
   * @param callbacks - Cleanup list for the requested phase.
   * @param run - Synchronous plugin callback.
   */
  private register(callbacks: (() => void)[], run: () => void) {
    if (!this.isInstalling || typeof run !== 'function') {
      throw new TypeError('Register cleanup functions during plugin setup')
    }

    callbacks.push(run)
  }

  /**
   * Register session cleanup for this installation.
   * @param run - Callback repeated on reset.
   */
  readonly onReset = (run: () => void) => this.register(this.resets, run)

  /**
   * Register resource cleanup for this installation.
   * @param run - Callback invoked on teardown.
   */
  readonly onDispose = (run: () => void) => this.register(this.disposals, run)

  /**
   * Preserve the first failure while allowing every cleanup to finish.
   * @param shouldDestroy - Release the installation instead of resetting its session.
   * @param shouldPreserveHistory - Allow multi-session recognizers to retain matching history.
   */
  clear(shouldDestroy: boolean, shouldPreserveHistory = false) {
    if (shouldPreserveHistory && this.hooks?.shouldPreserveOnRelease === true) {
      return
    }

    if (this.measure) {
      this.measure(shouldDestroy ? PHASE.destroy : PHASE.reset, () =>
        this.cleanup(shouldDestroy),
      )
    } else {
      this.cleanup(shouldDestroy)
    }
  }

  /**
   * Drain callbacks before rethrowing the earliest failure.
   * @param shouldDestroy - Release resources in reverse order.
   */
  private cleanup(shouldDestroy: boolean) {
    const errors: unknown[] = []

    attemptCleanup(() => {
      if (shouldDestroy) {
        this.hooks?.destroy?.()
      } else {
        this.hooks?.reset?.()
      }
    }, errors)

    if (shouldDestroy) {
      this.resets.length = 0
      delete this.hooks
      delete this.timedInputs

      for (let run = this.disposals.pop(); run; run = this.disposals.pop()) {
        attemptCleanup(run, errors)
      }
    } else {
      for (const run of this.resets) {
        attemptCleanup(run, errors)
      }
    }

    if (errors.length) {
      throw errors[0]
    }
  }
}
