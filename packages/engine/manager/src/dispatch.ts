import { INPUT_TYPE } from '@one-touch/core'
import type { GestureFrame } from '@one-touch/core'
import type { PluginDebugValue } from '@one-touch/plugin'
import { PluginLifecycle } from './cleanup.ts'
import type { Participant } from './composition.ts'
import { PHASE, TRACE } from './constants.ts'
import type { Runtime } from './runtime.ts'
import type { GestureTrace, PluginRegistration } from './types.ts'

/**
 * Select the phase once for all plugins receiving this frame.
 * @param frame - Accepted core input.
 * @returns The phase key, or undefined for intermediate contact changes.
 */
export function getFramePhase(frame: GestureFrame) {
  if (frame.isFirst) {
    return PHASE.onStart
  } else if (frame.isLast && frame.type === INPUT_TYPE.cancel) {
    return PHASE.onCancel
  } else if (frame.isLast) {
    return PHASE.onEnd
  }

  return frame.type === INPUT_TYPE.move ? PHASE.onMove : undefined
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
   * @param phaseKey - Phase shared by the current frame handlers.
   * @param allEnabled - Whether the runtime has ruled out individual exclusions.
   */
  onFrame(
    frame: GestureFrame<TRaw>,
    phaseKey = getFramePhase(frame),
    allEnabled?: boolean,
  ) {
    const hooks = this.timedInputs ?? this.hooks

    if (hooks && (allEnabled === true || this.acceptsFrame())) {
      const phase = phaseKey && hooks[phaseKey]

      if (phase) {
        phase.call(hooks, frame)

        if (!this.acceptsFrame()) {
          return
        }
      }

      hooks.onFrame?.(frame)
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

/**
 * Determine once per frame whether all plugins are eligible. Changes to
 * enabled state interrupt dispatch before the next hook runs.
 * @param runtime - Current plugin registrations and dispatch state.
 * @returns Whether the manager can skip per-plugin eligibility checks.
 */
export function areAllEnabled<
  TPlugins extends readonly PluginRegistration[],
  TRaw,
>(runtime: Runtime<TPlugins, TRaw>) {
  return (
    !runtime.isInterrupted
    && !runtime.isPaused
    && !runtime.disabledPlugins.size
    && !runtime.groups.length
    && !runtime.filters.length
  )
}

/**
 * Resolve the sole current listener without allocating a snapshot. Return
 * null for no observers and undefined when a full snapshot is required.
 * @param runtime - Source of public and dependency subscriptions.
 * @param key - Event owned by the emitting plugin.
 * @returns The direct callback or the applicable dispatch decision.
 */
export function getDirectListener<
  TPlugins extends readonly PluginRegistration[],
  TRaw,
>(runtime: Runtime<TPlugins, TRaw>, key: string) {
  const listeners = runtime.listeners.get(key)

  if (!listeners || listeners.size > 1 || runtime.subscriptions.has(key)) {
    return undefined
  }

  return listeners.size ? listeners.values().next().value : null
}

/**
 * Resolve competition and tracing before capturing the listener snapshot.
 * @param runtime - Manager owning the current dispatch.
 * @param name - Registered plugin name.
 * @param key - Validated event key.
 * @param payload - Data delivered to each listener.
 */
export function dispatchEvent<
  TPlugins extends readonly PluginRegistration[],
  TRaw,
>(
  runtime: Runtime<TPlugins, TRaw>,
  name: string,
  key: string,
  payload: unknown,
) {
  const entry = runtime.participants.get(name)
  const notify = () => {
    runtime.config.trace?.({
      kind: TRACE.event,
      timeStamp: runtime.timeStamp,
      plugin: name,
      event: key,
    })
    notifyListeners(runtime, key, payload)
  }

  const dispatch = entry ? () => entry.emit(notify) : notify

  if (runtime.isRunning) {
    dispatch()
  } else {
    runtime.execute(dispatch)
  }
}

/**
 * Capture public and internal subscriptions before invoking any listener.
 * @param runtime - Owner of user and dependency subscriptions.
 * @param key - Validated event name.
 * @param payload - Value shared by the listeners.
 */
function notifyListeners<TPlugins extends readonly PluginRegistration[], TRaw>(
  runtime: Runtime<TPlugins, TRaw>,
  key: string,
  payload: unknown,
) {
  const listeners = runtime.listeners.get(key)
  const internal = runtime.subscriptions.get(key)

  const snapshot = [...(listeners ?? [])]

  if (internal) {
    snapshot.push(...internal)
  }

  for (const listener of snapshot) {
    listener(payload)

    if (runtime.isInterrupted) {
      break
    }
  }
}
