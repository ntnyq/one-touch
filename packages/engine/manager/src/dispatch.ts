import { INPUT_TYPE } from '@one-touch/core'
import type { GestureFrame } from '@one-touch/core'
import type { PluginDebugValue, PluginHooks } from '@one-touch/plugin'
import { PluginLifecycle } from './cleanup.ts'
import type { Participant } from './composition.ts'
import { PHASE, TRACE } from './constants.ts'
import type { GestureTrace, PluginRegistration } from './types.ts'

/**
 * Dispatch only session boundaries and moves. Other contact changes still reach onFrame.
 * @param hooks - Installed input handlers.
 * @param frame - Accepted core input.
 */
function dispatchPhase<TRaw>(
  hooks: PluginHooks<TRaw>,
  frame: GestureFrame<TRaw>,
) {
  if (frame.isFirst) {
    hooks.onStart?.(frame)
  } else if (frame.type === INPUT_TYPE.cancel) {
    hooks.onCancel?.(frame)
  } else if (frame.isLast) {
    hooks.onEnd?.(frame)
  } else if (frame.type === INPUT_TYPE.move) {
    hooks.onMove?.(frame)
  }
}

/**
 * Keep first-frame decisions and competition state local to one installation.
 */
export class PluginDispatch<TRaw> extends PluginLifecycle<TRaw> {
  /**
   * Timers owned by competitors and plugins that can decline a session.
   */
  private tasks?: Map<() => void, number | undefined>
  /**
   * Block frames, tasks and emissions until the next session check.
   */
  private isExcluded = false

  /**
   * Competition controls for grouped plugins.
   */
  private readonly entry: Participant | undefined

  /**
   * Read the manager override at dispatch time.
   */
  private readonly isDisabled: () => boolean

  /**
   * Check for synchronous interruption by a callback.
   */
  private readonly shouldStop: () => boolean

  /**
   * @param entry - Competition controls, if grouped.
   * @param isDisabled - Current manager override.
   * @param shouldStop - Whether a callback interrupted dispatch.
   */
  constructor(
    entry: Participant | undefined,
    isDisabled: () => boolean,
    shouldStop: () => boolean,
  ) {
    super()
    this.shouldStop = shouldStop
    this.isDisabled = isDisabled
    this.entry = entry
    const member = entry?.member

    if (member) {
      this.tasks = member.tasks
      member.reset = preserve => this.clear(false, preserve)
    }
  }

  /**
   * @returns Whether the installation can emit or schedule work.
   */
  canRun() {
    return !this.isExcluded && !this.isDisabled()
  }

  /**
   * Accept measurements only from live dispatches. Check JavaScript callers
   * before a trace consumer can retain platform objects or non-finite numbers.
   * @param plugin - Name of the registration owning this context.
   * @param trace - Optional manager trace sink.
   * @param readTime - Logical time in milliseconds, absent outside active dispatch.
   * @returns A synchronous diagnostic writer scoped to the registration.
   */
  createDebugHandler(
    plugin: string,
    trace: ((entry: GestureTrace) => void) | undefined,
    readTime: () => number | undefined,
  ) {
    return (label: string, value: PluginDebugValue) => {
      if (!trace || !this.acceptsFrame()) {
        return
      }

      const timeStamp = readTime()

      if (
        timeStamp === undefined
        || typeof label !== 'string'
        || (value !== null
          && typeof value !== 'string'
          && typeof value !== 'boolean'
          && !Number.isFinite(value))
      ) {
        return
      }

      trace({
        kind: TRACE.debug,
        timeStamp,
        plugin,
        label,
        value,
      })
    }
  }

  /**
   * Create a first-frame check only for registrations with dynamic conditions.
   * @param plugin - Validated definition.
   * @param options - Settings resolved for this installation.
   * @param fail - Withdraw from competition or report a diagnostic.
   * @returns A session filter when either predicate is present.
   */
  createFilter(
    { enabled, apply }: PluginRegistration,
    options: unknown,
    fail: (reason: string) => void,
  ) {
    const check = typeof enabled === 'function' ? enabled : undefined

    if (!check && !apply) {
      return undefined
    }

    this.tasks ??= new Map()
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- The same definition resolves and consumes these settings.
    const settings = options as never

    return (frame: GestureFrame<TRaw>) => {
      this.isExcluded = false

      if (!this.acceptsFrame()) {
        return
      }

      const active = !check || check(frame, settings)
      const matches =
        active && !this.shouldStop() && (apply?.(frame, settings) ?? true)

      if (!matches && !this.shouldStop()) {
        this.exclude()
        fail(active ? 'Plugin not applicable' : 'Plugin disabled')
      }
    }
  }

  /**
   * Competition withdrawal already cancels member tasks and resets its hooks.
   */
  private exclude() {
    this.isExcluded = true

    if (!this.entry || this.entry.isParallel) {
      for (const stop of this.tasks?.keys() ?? []) {
        stop()
      }

      this.clear(false)
    }
  }

  /**
   * @returns Whether this plugin can continue processing the current frame.
   */
  acceptsFrame() {
    return (
      this.canRun()
      && this.entry?.member.hasFailed !== true
      && !this.shouldStop()
    )
  }

  /**
   * Recheck after a phase hook in case it failed or synchronously reset the manager.
   * @param frame - Current accepted input.
   */
  onFrame(frame: GestureFrame<TRaw>) {
    const hooks = this.timedInputs ?? this.hooks

    if (hooks && this.acceptsFrame()) {
      dispatchPhase(hooks, frame)

      if (hooks.onFrame && this.acceptsFrame()) {
        hooks.onFrame(frame)
      }
    }
  }

  /**
   * Track timers for a competitor so losing cancels its work.
   * @param schedule - Manager clock with lifetime checks.
   * @param delay - Delay in milliseconds.
   * @param callback - Task owned by the plugin.
   * @returns Cancellation function.
   */
  task(
    schedule: (delay: number, run: () => void) => () => void,
    delay: number,
    callback: () => void,
  ) {
    const { tasks, measure } = this
    const run = measure ? () => measure(PHASE.timer, callback) : callback
    const member = this.entry?.member

    if (!tasks) {
      return schedule(delay, run)
    }

    if (member?.hasFailed === true) {
      return () => {}
    }

    const session = member?.session
    const cancel = schedule(delay, () => {
      tasks.delete(stop)

      if (!member) {
        run()

        return
      }

      // A delayed single tap must not win a second competition during a hold.
      member.isConfirming = session !== member.session

      try {
        run()
      } finally {
        member.isConfirming = false
      }
    })

    function stop() {
      tasks?.delete(stop)
      cancel()
    }

    tasks.set(
      stop,
      this.hooks?.shouldPreserveOnRelease === true ? session : undefined,
    )

    return stop
  }

  /**
   * Clear local references after the manager has cancelled all timers.
   */
  reset() {
    this.tasks?.clear()
    this.isExcluded = false
    this.clear(false)
  }

  /**
   * Release the installation after manager teardown or rollback.
   */
  destroy() {
    this.tasks?.clear()
    this.clear(true)
  }
}
