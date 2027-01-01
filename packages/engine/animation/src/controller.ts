import { createTimeline } from './timeline.ts'
import type {
  AnimationOptions,
  AnimationSample,
  FrameScheduler,
  PlaybackOptions,
  Timeline,
} from './types.ts'

/**
 * Observable playback states. Completion and cancellation are terminal.
 */
const STATUS = {
  /**
   * Waiting for play.
   */
  idle: 'idle',
  /**
   * Advancing on frames.
   */
  running: 'running',
  /**
   * Holding the last sample.
   */
  paused: 'paused',
  /**
   * All children completed.
   */
  completed: 'completed',
  /**
   * Stopped explicitly or by an exception.
   */
  cancelled: 'cancelled',
} as const

/**
 * Resolve browser APIs lazily so importing the module works on other hosts.
 * @returns A frame source bound to the current global object.
 */
function getScheduler(): FrameScheduler {
  const host = globalThis as {
    requestAnimationFrame?: FrameScheduler['request']
    cancelAnimationFrame?: FrameScheduler['cancel']
  }

  if (!host.requestAnimationFrame || !host.cancelAnimationFrame) {
    throw new Error('Provide a frame scheduler')
  }

  return {
    request: host.requestAnimationFrame.bind(host),
    cancel: host.cancelAnimationFrame.bind(host),
  }
}

/**
 * Track the frame clock separately from playback state.
 * @param source - Optional host scheduler.
 * @param advance - Run the next step while the request remains current.
 * @param fail - Mark the controller cancelled on a host or sampler failure.
 * @returns Operations for scheduling and invalidating frames.
 */
function createClock(
  source: FrameScheduler | undefined,
  advance: (elapsed: number, isActive: () => boolean) => void,
  fail: () => void,
) {
  let scheduler = source
  let elapsed = 0
  let previous: number | undefined
  let handle: number | undefined
  let generation = 0

  function clearFrame() {
    generation++
    const pending = handle

    handle = undefined
    previous = undefined

    if (pending !== undefined) {
      scheduler?.cancel(pending)
    }
  }

  function schedule() {
    const token = ++generation
    const isActive = () => token === generation

    try {
      scheduler ??= getScheduler()
      handle = scheduler.request(time => {
        if (!isActive()) {
          return
        }

        handle = undefined

        try {
          if (
            !Number.isFinite(time)
            || (previous !== undefined && time < previous)
          ) {
            throw new RangeError('Invalid frame timestamp')
          }

          elapsed += time - (previous ?? time)
          previous = time
          advance(elapsed, isActive)
        } catch (error) {
          fail()
          clearFrame()

          throw error
        }
      })
    } catch (error) {
      fail()
      clearFrame()

      throw error
    }
  }

  return {
    schedule,
    clearFrame,
  }
}

/**
 * Prepare a single playback. The first frame after play or resume has zero delta.
 * @param timeline - Reusable animation or composition.
 * @param options - Frame source and terminal callbacks.
 * @returns An idle controller. Stale callbacks are ignored even after resuming.
 * @example
 * ```typescript
 * import { createAnimationController, delay } from 'one-touch/animation'
 * const player = createAnimationController(delay(250))
 * player.play()
 * player.pause()
 * player.resume()
 * player.cancel()
 * ```
 */
export function createAnimationController(
  timeline: Timeline,
  options: AnimationOptions = {},
) {
  const step = timeline()
  let status: (typeof STATUS)[keyof typeof STATUS] = STATUS.idle
  const { schedule, clearFrame } = createClock(
    options.scheduler,
    advance,
    () => {
      if (status !== STATUS.completed) {
        status = STATUS.cancelled
      }
    },
  )

  function advance(elapsed: number, isActive: () => boolean) {
    const done = step(elapsed, isActive) !== undefined

    // Update callbacks can cancel or pause and requeue playback synchronously.
    if (status === STATUS.cancelled) {
      return
    }

    if (done) {
      status = STATUS.completed
      clearFrame()
      options.onComplete?.()
    } else if (isActive()) {
      schedule()
    }
  }

  function start() {
    status = STATUS.running
    schedule()
  }

  return {
    /**
     * Read the current playback state.
     * @returns The current status, initially `idle`.
     * @example
     * ```typescript
     * import { createAnimationController, delay } from 'one-touch/animation'
     * const player = createAnimationController(delay(100))
     * player.getStatus()
     * ```
     */
    getStatus: () => status,
    /**
     * Start an idle controller.
     * @example
     * ```typescript
     * import { createAnimationController, delay } from 'one-touch/animation'
     * const player = createAnimationController(delay(100))
     * player.play()
     * ```
     */
    play() {
      if (status === STATUS.idle) {
        start()
      }
    },
    /**
     * Preserve elapsed time and cancel the pending frame.
     * @example
     * ```typescript
     * import { createAnimationController, delay } from 'one-touch/animation'
     * const player = createAnimationController(delay(100))
     * player.play()
     * player.pause()
     * ```
     */
    pause() {
      if (status === STATUS.running) {
        status = STATUS.paused
        clearFrame()
      }
    },
    /**
     * Continue from the paused sample.
     * @example
     * ```typescript
     * import { createAnimationController, delay } from 'one-touch/animation'
     * const player = createAnimationController(delay(100))
     * player.play()
     * player.pause()
     * player.resume()
     * ```
     */
    resume() {
      if (status === STATUS.paused) {
        start()
      }
    },
    /**
     * Stop once and release the pending frame.
     * @example
     * ```typescript
     * import { createAnimationController, delay } from 'one-touch/animation'
     * const player = createAnimationController(delay(100))
     * player.cancel()
     * ```
     */
    cancel() {
      if (status === STATUS.completed || status === STATUS.cancelled) {
        return
      }

      status = STATUS.cancelled
      clearFrame()
      options.onCancel?.()
    },
  }
}

/**
 * Start a motion immediately using the same controls as a composed timeline.
 * @param sample - Motion sampled in elapsed milliseconds.
 * @param options - Renderer, frame source and lifecycle callbacks.
 * @returns A running controller.
 * @example
 * ```typescript
 * import { animate } from 'one-touch/animation'
 * import { createSpring } from 'one-touch/physics'
 * const player=animate(createSpring(0,100),{onUpdate:s=>console.log(s.value)})
 * player.cancel()
 * ```
 */
export function animate<T extends AnimationSample>(
  sample: (elapsed: number) => T,
  options: PlaybackOptions<T>,
) {
  const player = createAnimationController(
    createTimeline(sample, options.onUpdate),
    options,
  )

  player.play()

  return player
}
