import { createGesture, INPUT_TYPE } from '@one-touch/core'
import type { GestureFrame } from '@one-touch/core'
import type { PluginHooks } from '@one-touch/plugin'
import { attemptCleanup, cleanupHooks } from './cleanup.ts'
import { createComposition } from './composition.ts'
import type { Participant } from './composition.ts'
import { TRACE } from './constants.ts'
import { resolveContextOptions, isListener } from './options.ts'
import { validate, getCallbackName } from './registry.ts'
import type {
  GestureManager,
  ManagerOptions,
  PluginRegistration,
} from './types.ts'

/**
 * Isolate all mutable dispatch state from reusable plugin definitions.
 */
export class Runtime<TPlugins extends readonly PluginRegistration[], TRaw> {
  /**
   * Disabled registrations persist across session resets and global pauses.
   */
  readonly disabledPlugins = new Set<string>()
  /**
   * Global input state retained when replacing the session.
   */
  isPaused = false

  readonly registry
  readonly groups
  readonly participants
  readonly config: ManagerOptions<TPlugins, TRaw>
  readonly hooks: PluginHooks<TRaw>[] = []
  /**
   * A private index of subscriber sets shared across option updates.
   */
  readonly listeners: Map<string, Set<(data: unknown) => void>>
  readonly timers = new Set<() => void>()
  /**
   * Latest input time or logical deadline of a delayed notification in milliseconds.
   */
  timeStamp = 0
  readonly values = new Map<() => unknown, unknown>()
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Plugin installation defines each extension before the constructor returns.
  readonly extensions = {} as GestureManager<TPlugins, TRaw>['extensions']
  isDestroyed = false
  isCleaning = false
  isRunning = false
  isInterrupted = false
  isReady = false

  /**
   * Validate registrations before setup and roll back partial installations.
   * @param config - Manager configuration for this instance.
   * @param previous - Retain subscriptions before setup checks observed events.
   */
  constructor(
    config: ManagerOptions<TPlugins, TRaw>,
    previous?: Runtime<TPlugins, TRaw>,
  ) {
    this.config = {
      ...config,
      plugins: [...config.plugins],
    }
    this.listeners = new Map(previous?.listeners)
    this.session = createGesture<TRaw>({
      ...(config.mapPoint && {
        mapPoint: config.mapPoint,
      }),
      onInput: this.dispatch.bind(this),
    })

    this.registry = validate(this.config.plugins)
    const composition = createComposition(config.rules ?? [], this.registry)

    this.groups = composition.groups
    this.participants = composition.participants

    try {
      for (const plugin of this.config.plugins) {
        this.install(plugin)
      }

      this.isReady = true
    } catch (error) {
      try {
        this.clear(true, false)
      } catch {
        /* Preserve the original setup failure. */
      }

      throw error
    }
  }

  /**
   * Synchronize the core session with the manager pause flag.
   * @param isPaused - Whether to ignore new input.
   */
  setPaused(isPaused: boolean) {
    this.isPaused = isPaused

    if (isPaused) {
      this.session.disable()
    } else {
      this.session.enable()
    }
  }

  /**
   * Check for a synchronous reset, cancellation or destruction by a callback.
   * @returns Whether to stop the current dispatch.
   */
  shouldStop() {
    return this.isInterrupted
  }

  /**
   * Report explicit withdrawals directly for parallel plugins. Competition
   * members report through reject so elimination is recorded exactly once.
   * @param name - Registered plugin name.
   * @param entry - Optional group membership.
   * @returns The plugin failure callback.
   */
  createFailureHandler(name: string, entry: Participant | undefined) {
    const report = (reason: string) =>
      this.config.trace?.({
        kind: TRACE.failure,
        timeStamp: this.timeStamp,
        plugin: name,
        reason,
      })

    if (entry && !entry.isParallel && this.config.trace) {
      const { member } = entry

      member.onReject = report
    }

    return (reason = 'Recognizer declined') => {
      if (
        this.isReady
        && this.isRunning
        && !this.isInterrupted
        && !this.isCleaning
      ) {
        if (entry && !entry.isParallel) {
          entry.fail(reason)
        } else {
          report(reason)
        }
      }
    }
  }

  /**
   * Create an isolated context and register option callbacks.
   * @param plugin - Validated definition.
   */
  install(plugin: PluginRegistration) {
    const { name } = plugin
    const keys = this.registry.get(name)

    for (const key of keys ?? []) {
      const callback = Reflect.get(this.config, getCallbackName(key))
      const listeners =
        this.listeners.get(key)
        ?? new Set(isListener(callback) ? [callback] : [])

      this.listeners.set(key, listeners)
    }

    const entry = this.participants.get(name)
    const member = entry?.member
    const fail = this.createFailureHandler(name, entry)
    const schedule = (delay: number, run: () => void) =>
      this.task(entry, delay, run)
    const emit = (key: string, payload: unknown) => {
      if (!this.disabledPlugins.has(name)) {
        this.emit(name, key, payload)
      }
    }
    const isEventNeeded = (key: string) =>
      entry !== undefined || (this.listeners.get(key)?.size ?? 0) > 0
    const context = {
      isEventNeeded,
      getShared: member
        ? <TValue>(init: () => TValue) => member.getShared(init)
        : this.getShared.bind(this),
      fail,
      schedule,
      options: resolveContextOptions(this.config, plugin),
      emit,
    }
    // The tuple erases individual context types after definePlugin has checked them.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Each context is built for the matching definition.
    const hook = plugin.setup(context as never)

    this.bind(hook, entry, name)

    if (typeof hook.onFrame !== 'function') {
      throw new TypeError(`Missing onFrame: ${name}`)
    }

    if ('extension' in hook) {
      Object.defineProperty(this.extensions, name, {
        value: hook.extension,
        enumerable: true,
      })
    }
  }

  /**
   * Skip frames for recognizers eliminated from a competition.
   * @param hook - Instance hooks.
   * @param name - Registered plugin name.
   * @param entry - Optional participant controls.
   */
  bind(hook: PluginHooks<TRaw>, entry: Participant | undefined, name: string) {
    const member = entry?.member

    if (member) {
      member.reset = isSilentRelease => {
        // Multi-session recognizers retain only their matching history.
        if (!isSilentRelease || hook.shouldPreserveOnRelease !== true) {
          hook.reset?.()
        }
      }
    }

    const { disabledPlugins } = this

    this.hooks.push({
      onFrame(frame) {
        if (!disabledPlugins.has(name) && member?.hasFailed !== true) {
          hook.onFrame(frame)
        }
      },
      reset: () => hook.reset?.(),
      destroy: () => hook.destroy?.(),
    })
  }

  /**
   * Cache one measurement source for parallel recognizers.
   * @param initialize - Factory used as the cache key.
   * @returns The value for this manager.
   */
  getShared<TValue>(initialize: () => TValue): TValue {
    if (!this.values.has(initialize)) {
      this.values.set(initialize, initialize())
    }

    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- The initializer uniquely identifies the cached result.
    return this.values.get(initialize) as TValue
  }

  /**
   * Invalidate pending dispatch before invoking cleanup.
   * @param shouldDestroy - Destroy permanently when true.
   * @param shouldTrace - Omit internal teardown when the public manager survives.
   */
  clear(shouldDestroy = false, shouldTrace?: boolean) {
    if (this.isCleaning || this.isDestroyed) {
      return
    }

    this.isInterrupted = true
    this.isCleaning = true
    this.isDestroyed = shouldDestroy

    const errors: unknown[] = []

    try {
      if (shouldDestroy) {
        this.session.destroy()
      } else {
        this.session.reset()
      }

      for (const stop of this.timers) {
        attemptCleanup(stop, errors)
      }

      this.timers.clear()

      for (const group of this.groups) {
        group.renew()
      }

      for (const { member } of this.participants.values()) {
        member.tasks.clear()
      }

      cleanupHooks(this.hooks, shouldDestroy, errors)

      if (shouldDestroy) {
        this.listeners.clear()
        this.hooks.length = 0
        this.values.clear()
        this.participants.clear()
        this.groups.length = 0
      }
    } finally {
      this.isCleaning = false
    }

    attemptCleanup(() => this.traceCleanup(shouldDestroy, shouldTrace), errors)

    if (errors.length) {
      throw errors[0]
    }
  }

  /**
   * Record completion only after all resources have been released.
   * @param shouldDestroy - Whether the manager has been destroyed.
   * @param shouldTrace - Whether this cleanup is public.
   */
  traceCleanup(shouldDestroy: boolean, shouldTrace = true) {
    if (shouldTrace) {
      this.config.trace?.({
        kind: shouldDestroy ? TRACE.destroy : TRACE.reset,
        timeStamp: this.timeStamp,
      })
    }
  }

  /**
   * Guard against nested input and recover after synchronous failures.
   * @param run - Frame, notification or scheduled task.
   * @param shouldResetOnCancel - Reset after successful cancellation.
   * @returns The operation result.
   */
  execute<TResult>(run: () => TResult, shouldResetOnCancel = false) {
    if (this.isRunning || this.isCleaning) {
      throw new Error('Nested gesture dispatch')
    }

    this.isRunning = true
    this.isInterrupted = false

    try {
      const result = run()

      if (shouldResetOnCancel && !this.shouldStop()) {
        this.clear()
      }

      return result
    } catch (error) {
      if (!this.shouldStop()) {
        try {
          this.clear()
        } catch {
          /* Preserve the original dispatch error. */
        }
      }

      throw error
    } finally {
      this.isRunning = false
    }
  }

  /**
   * Suppress plugin work during teardown and after a synchronous interruption.
   */
  private isInactive() {
    return (
      this.isCleaning
      || this.isDestroyed
      || (this.isRunning && this.isInterrupted)
    )
  }

  /**
   * Keep delayed work within the manager lifetime.
   * @param delay - Nonnegative milliseconds.
   * @param run - Task to invoke.
   * @returns Idempotent timer cancellation.
   */
  schedule(delay: number, run: () => void) {
    if (this.isInactive()) {
      return () => {}
    }

    if (!Number.isFinite(delay) || delay < 0) {
      throw new RangeError('Invalid timer delay')
    }

    const due = this.timeStamp + delay
    const fire = () => {
      if (this.timers.delete(stop)) {
        this.timeStamp =
          this.config.clock?.getTime() ?? Math.max(this.timeStamp, due)
        this.execute(run)
      }
    }
    const cancel =
      this.config.clock?.schedule(delay, fire) ?? scheduleTimer(delay, fire)
    const stop = () => {
      if (this.timers.delete(stop)) {
        cancel()
      }
    }

    this.timers.add(stop)

    return stop
  }

  /**
   * Dispatch in registration order and complete arbitration before onInput.
   * @param frame - Accepted core frame.
   */
  dispatch(frame: GestureFrame<TRaw>) {
    this.beginFrame(frame)
    const isCancelFrame = frame.type === INPUT_TYPE.cancel

    for (const hook of this.hooks) {
      hook.onFrame(frame)

      if (this.isInterrupted) {
        return
      }
    }

    if (frame.isLast && !isCancelFrame) {
      for (const group of this.groups) {
        group.end()

        if (this.isInterrupted) {
          return
        }
      }
    }

    this.config.onInput?.(frame)
  }

  /**
   * Start a new arbitration round and record the input before recognition.
   * @param frame - Accepted core frame.
   */
  beginFrame(frame: GestureFrame<TRaw>) {
    this.timeStamp = frame.timeStamp
    this.config.trace?.({
      kind: TRACE.input,
      timeStamp: this.timeStamp,
      type: frame.type,
      contacts: frame.points.length,
      isFirst: frame.isFirst,
    })
    const isCancelFrame = frame.type === INPUT_TYPE.cancel

    for (const group of this.groups) {
      if (frame.isFirst) {
        group.renew()
      }

      group.begin(isCancelFrame)
    }

    if (frame.isFirst) {
      for (const name of this.disabledPlugins) {
        this.participants.get(name)?.fail('Plugin disabled')
      }
    }
  }

  /**
   * Core session projecting input before plugin dispatch.
   */
  readonly session

  /**
   * Track timers for a competitor so losing cancels its work.
   * @param entry - Competition state, if grouped.
   * @param delay - Delay in milliseconds.
   * @param run - Task owned by the plugin.
   * @returns Cancellation function.
   */
  task(entry: Participant | undefined, delay: number, run: () => void) {
    const member = entry?.member

    if (!member) {
      return this.schedule(delay, run)
    }

    if (member.hasFailed || this.isInactive()) {
      return () => {}
    }

    const session = member.session
    const cancel = this.schedule(delay, () => {
      member.tasks.delete(stop)
      // A delayed single tap must not win a second competition during a hold.
      member.isConfirming = session !== member.session

      try {
        run()
      } finally {
        member.isConfirming = false
      }
    })

    function stop() {
      member?.tasks.delete(stop)
      cancel()
    }

    member.tasks.add(stop)

    return stop
  }

  /**
   * Validate ownership and notify a snapshot of subscribers.
   * @param name - Emitting plugin.
   * @param key - Event name.
   * @param payload - Event data.
   */
  emit(name: string, key: string, payload: unknown) {
    const keys = this.registry.get(name)
    const entry = this.participants.get(name)

    if (this.isInactive()) {
      return
    }

    if (!this.isReady || keys?.has(key) !== true) {
      throw new Error(`${name} cannot emit ${key}`)
    }

    const notify = () => {
      this.config.trace?.({
        kind: TRACE.event,
        timeStamp: this.timeStamp,
        plugin: name,
        event: key,
      })
      const snapshot = [...(this.listeners.get(key) ?? [])]

      for (const listener of snapshot) {
        listener(payload)

        if (this.isInterrupted) {
          break
        }
      }
    }

    const dispatch = entry ? () => entry.emit(notify) : notify

    if (this.isRunning) {
      dispatch()
    } else {
      this.execute(dispatch)
    }
  }

  /**
   * Allow cancellation during a gesture callback without resuming the interrupted frame.
   */
  cancel() {
    if (this.isDestroyed || this.isCleaning) {
      return
    }

    if (this.isRunning) {
      // Interrupt the current frame after delivering cancellation to active recognizers.
      if (!this.isInterrupted) {
        this.session.cancel()

        if (!this.shouldStop()) {
          this.clear()
        }
      }

      return
    }

    this.execute(() => this.session.cancel(), true)
  }
}

/**
 * Schedule work on the platform clock.
 * @param delay - Milliseconds before dispatch.
 * @param run - Deferred plugin operation.
 * @returns Cancellation function.
 */
function scheduleTimer(delay: number, run: () => void) {
  // Host timers can truncate delays beyond the signed 32-bit millisecond range.
  if (delay > 2147483647) {
    throw new RangeError('Host timer delay too large')
  }

  const id = setTimeout(run, delay)

  return () => clearTimeout(id)
}
