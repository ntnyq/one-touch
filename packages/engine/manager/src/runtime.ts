import { createSession, INPUT_TYPE } from '@one-touch/core'
import type { GestureFrame, GestureInput } from '@one-touch/core'
import { attemptCleanup, cleanupHooks } from './cleanup.ts'
import { createComposition } from './composition.ts'
import type { Participant } from './composition.ts'
import { TRACE } from './constants.ts'
import { createDependencyContext } from './dependencies.ts'
import {
  areAllEnabled,
  getDirectListener,
  getFramePhase,
  dispatchEvent,
  PluginDispatch,
} from './dispatch.ts'
import { createInspection } from './inspection.ts'
import { copyManagerConfig, isListener } from './options.ts'
import { getCallbackName } from './registry.ts'
import { createMeasurement, scheduleTimer } from './timing.ts'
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

  /**
   * Declared event names indexed by plugin name after validation.
   */
  readonly registry
  /**
   * Queries scoped to this installation, including during rollback.
   */
  readonly inspection
  /**
   * Composition groups advanced and reset together with the session.
   */
  readonly groups
  /**
   * Group membership and arbitration callbacks indexed by plugin name.
   */
  readonly participants
  /**
   * Manager settings with a snapshot of the plugin registration order.
   */
  readonly config: ManagerOptions<TPlugins, TRaw>
  /**
   * Installed frame and lifecycle handlers in registration order.
   */
  readonly hooks: PluginDispatch<TRaw>[] = []
  /**
   * Evaluate session predicates before any recognizer can claim the first frame.
   */
  readonly filters: ((frame: GestureFrame<TRaw>) => void)[] = []
  /**
   * A private index of subscriber sets shared across option updates.
   */
  readonly listeners: Map<string, Set<(data: unknown) => void>>
  /**
   * Dependency listeners belong exclusively to this installation.
   */
  readonly subscriptions = new Map<string, Set<(data: unknown) => void>>()
  /**
   * Cancellation callbacks for outstanding scheduled tasks.
   */
  readonly timers = new Set<() => void>()
  /**
   * Latest input time or logical deadline of a delayed notification in milliseconds.
   */
  timeStamp = 0
  /**
   * Shared plugin state keyed by initializer identity and retained across resets.
   */
  readonly values = new Map<() => unknown, unknown>()
  /**
   * Instance extensions populated by plugin setup and keyed by plugin name.
   */
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Plugin installation defines each extension before the constructor returns.
  readonly extensions = {} as GestureManager<TPlugins, TRaw>['extensions']
  /**
   * Permanently reject input once destruction begins.
   */
  isDestroyed = false
  /**
   * Guard against reentrant cleanup while releasing timers and plugin state.
   */
  isCleaning = false
  /**
   * Prevent nested dispatch while processing an input or scheduled callback.
   */
  isRunning = false
  /**
   * Stop the current dispatch when a callback cancels, resets or destroys the session.
   */
  isInterrupted = false
  /**
   * Allow failure reports only after every plugin has completed setup.
   */
  isReady = false

  /**
   * Validate registrations before setup and roll back partial installations.
   * @param config - Manager configuration for this instance.
   * @param previous - Retain subscriptions before setup checks observed events.
   * @param overrides - Explicit fields accumulated by successful patches.
   */
  constructor(
    config: ManagerOptions<TPlugins, TRaw>,
    previous?: Runtime<TPlugins, TRaw>,
    overrides?: object,
  ) {
    this.config = copyManagerConfig(config)
    this.listeners = new Map(previous?.listeners)
    this.session = createSession<TRaw>({
      ...this.config,
      onInput: this.dispatch.bind(this),
    })

    // Setup can schedule work before the replacement becomes the live manager.
    if (previous) {
      this.setPaused(previous.isPaused)
    }

    this.inspection = createInspection<TPlugins>(this.config, overrides)
    this.registry = this.inspection.registry
    const composition = createComposition(config.rules ?? [], this.registry)

    this.groups = composition.groups
    this.participants = composition.participants

    try {
      for (const plugin of this.config.plugins) {
        if (
          previous
            ? previous.disabledPlugins.has(plugin.name)
            : plugin.enabled === false
        ) {
          this.disabledPlugins.add(plugin.name)
        }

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
    if (!entry && !this.config.trace) {
      return () => {}
    }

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
   * Retain live subscriptions when replacing a manager's plugin settings.
   * @param name - Validated registration owning the event keys.
   */
  private installListeners(name: string) {
    for (const key of this.registry.get(name) ?? []) {
      const callback = Reflect.get(this.config, getCallbackName(key))
      const listeners =
        this.listeners.get(key)
        ?? new Set(isListener(callback) ? [callback] : [])

      this.listeners.set(key, listeners)
    }
  }

  /**
   * Create an isolated context and register option callbacks.
   * @param plugin - Validated definition.
   */
  install(plugin: PluginRegistration) {
    const { name } = plugin

    this.installListeners(name)

    const entry = this.participants.get(name)
    const member = entry?.member
    const fail = this.createFailureHandler(name, entry)
    const options = this.inspection.resolve(plugin)
    const lifecycle = new PluginDispatch<TRaw>(
      entry,
      () => this.isPaused || this.disabledPlugins.has(name),
      () => this.isInterrupted,
    )

    lifecycle.measure = createMeasurement(this, name)

    const scheduleTask = this.schedule.bind(this)
    const schedule = (delay: number, run: () => void) =>
      lifecycle.canRun() && !this.isInactive()
        ? lifecycle.task(scheduleTask, delay, run)
        : () => {}
    const emit = this.createEmitter(name, lifecycle, entry)
    const isEventNeeded = (key: string) =>
      entry !== undefined
      || (this.listeners.get(key)?.size ?? 0) > 0
      || (this.subscriptions.get(key)?.size ?? 0) > 0
    const context = {
      ...createDependencyContext(plugin, lifecycle, this),
      debug: lifecycle.createDebugHandler(name, this.config.trace, () =>
        this.isRunning && !this.isInactive() ? this.timeStamp : undefined,
      ),
      onReset: lifecycle.onReset,
      onDispose: lifecycle.onDispose,
      isEventNeeded,
      getShared: member
        ? <TValue>(init: () => TValue) => member.getShared(init)
        : this.getShared.bind(this),
      fail,
      schedule,
      options,
      emit,
    }

    this.hooks.push(lifecycle)
    const filter = lifecycle.createFilter(plugin, options, fail)

    if (filter) {
      this.filters.push(filter)
    }

    const hook = lifecycle.install(plugin, context)

    if ('extension' in hook) {
      Object.defineProperty(this.extensions, name, {
        value: hook.extension,
        enumerable: true,
      })
    }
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
        this.subscriptions.clear()
        this.hooks.length = 0
        this.filters.length = 0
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
   * Reset after a terminal cancellation while retaining surviving contacts.
   * @param input - Native sample normalized by the platform adapter.
   * @returns The accepted frame, or undefined for ignored input.
   */
  feed(input: GestureInput<TRaw>) {
    return this.isDestroyed
      ? undefined
      : this.execute(
          () => this.session.feed(input),
          input.type === INPUT_TYPE.cancel && !!this.session.getState(),
        )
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

      if (
        shouldResetOnCancel
        && !this.session.getState()
        && !this.shouldStop()
      ) {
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
   * @returns Whether cleanup, destruction or interruption blocks the current operation.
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

    const phase = getFramePhase(frame)
    const allEnabled = areAllEnabled(this)

    for (const hook of this.hooks) {
      hook.onFrame(frame, phase, allEnabled)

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

    for (const group of this.groups) {
      if (frame.isFirst) {
        group.renew()
      }

      group.begin(frame.isLast && frame.type === INPUT_TYPE.cancel)
    }

    if (frame.isFirst) {
      for (const name of this.disabledPlugins) {
        this.participants.get(name)?.fail('Plugin disabled')
      }

      for (const filter of this.filters) {
        if (this.isInterrupted) {
          return
        }

        filter(frame)
      }
    }
  }

  /**
   * Core session projecting input before plugin dispatch.
   */
  readonly session

  /**
   * Resolve stable registration data once and read live subscriptions on emit.
   * @param name - Emitting plugin.
   * @param lifecycle - Current eligibility and cleanup state.
   * @param entry - Optional arbitration participant.
   * @returns An event dispatcher scoped to the installation.
   */
  private createEmitter(
    name: string,
    lifecycle: PluginDispatch<TRaw>,
    entry: Participant | undefined,
  ) {
    const keys = this.registry.get(name)
    const direct = !entry && !this.config.trace

    return (key: string, payload: unknown) => {
      if (!lifecycle.canRun() || this.isInactive()) {
        return
      }

      if (!this.isReady || keys?.has(key) !== true) {
        throw new Error(`${name} cannot emit ${key}`)
      }

      if (direct && this.isRunning) {
        const listener = getDirectListener(this, key)

        if (listener !== undefined) {
          listener?.(payload)

          return
        }
      }

      dispatchEvent(this, name, key, payload)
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
