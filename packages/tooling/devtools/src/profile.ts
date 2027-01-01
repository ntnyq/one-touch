import { INPUT_TYPE } from '@one-touch/core'
import type { GestureFrame } from '@one-touch/core'
import { TRACE } from '@one-touch/manager'
import type { GestureTrace } from '@one-touch/manager'
import { PROFILE_DEFAULTS } from './constants.ts'
import { createRecorder } from './recorder.ts'

/**
 * Summarize valid millisecond intervals using nearest-rank percentiles.
 * @param values - Elapsed times in capture order.
 * @returns Null timings when the clock supplied no usable intervals.
 */
export function summarizeTimes(values: number[]) {
  // oxlint-disable-next-line unicorn/no-array-sort -- Support older mini program runtimes.
  const sorted = [...values].sort((a, b) => a - b)
  const count = sorted.length
  const total = sorted.reduce((sum, value) => sum + value, 0)

  return {
    count,
    mean: count ? total / count : null,
    p95: sorted[Math.ceil(count * 0.95) - 1] ?? null,
    max: sorted[count - 1] ?? null,
  }
}

/**
 * Retain zero-duration samples on coarse clocks and skip clock reversals.
 * @param samples - Timing series in milliseconds.
 * @param elapsed - Difference between two clock readings.
 */
function recordInterval(samples: number[], elapsed: number) {
  if (Number.isFinite(elapsed) && elapsed >= 0) {
    samples.push(elapsed)
  }
}

/**
 * Allocate independent buffers for each recording.
 * @returns Mutable counters and samples for a single capture.
 */
function createSamples() {
  const samples = {
    recognition: [] as number[],
    latency: [] as number[],
    events: new Map<string, number>(),
    frames: 0,
    dispatches: 0,
    truncated: false,
    started: undefined as number | undefined,
    trackDispatch,
  }

  return samples

  /**
   * Handle input boundaries and asynchronous dispatches.
   * @param entry - Manager notification.
   * @param now - Millisecond clock.
   * @param limit - Maximum number of frames.
   */
  function trackDispatch(
    entry: GestureTrace,
    now: () => number,
    limit: number,
  ) {
    if (entry.kind === TRACE.input) {
      if (samples.frames === limit) {
        samples.truncated = true
      } else if (samples.frames || entry.isFirst) {
        samples.started = now()
      }
    } else if (entry.kind === TRACE.event) {
      if (samples.frames || samples.started !== undefined) {
        samples.dispatches++
        samples.events.set(
          entry.event,
          (samples.events.get(entry.event) ?? 0) + 1,
        )
      }
    } else if (!('plugin' in entry)) {
      samples.started = undefined
    }
  }
}

/**
 * Capture replayable inputs and measure synchronous recognition including subscribers.
 * @param options - Millisecond clock, explicit shared input time origin and frame limit.
 * @returns Manager hooks and controls for one bounded capture at a time.
 * @example
 * ```typescript
 * import { createGesture } from 'one-touch'
 * import { createGestureProfiler } from 'one-touch/devtools'
 * const profile = createGestureProfiler({now:Date.now})
 * const gesture = createGesture({trace:profile.trace,onInput:profile.onInput})
 * profile.start()
 * console.log(profile.stop().metrics)
 * gesture.destroy()
 * ```
 */
export function createGestureProfiler(options: {
  /**
   * Read a clock in milliseconds before and after recognition.
   */
  now: () => number
  /**
   * Measure input latency when frame timestamps and now share a time origin.
   * @default false
   */
  sharedTimeOrigin?: boolean
  /**
   * Positive integer limit across all sessions in one capture.
   * @default 4096
   */
  maxFrames?: number
}) {
  const {
    now,
    sharedTimeOrigin = false,
    maxFrames = PROFILE_DEFAULTS.maxFrames,
  } = options

  if (!Number.isSafeInteger(maxFrames) || maxFrames < 1) {
    throw new RangeError('Expected a positive frame limit')
  }

  const recorder = createRecorder()
  let samples = createSamples()
  let enabled = false

  return {
    /**
     * Wait for a new session and discard previous samples.
     * @example
     * ```typescript
     * import { createGestureProfiler } from 'one-touch/devtools'
     * const profile = createGestureProfiler({ now: Date.now })
     * profile.start() // Begin a fresh capture.
     * ```
     */
    start() {
      recorder.start()
      samples = createSamples()
      enabled = true
    },
    /**
     * Count delivered events including timers.
     * @param entry - Trace from one manager.
     * @example
     * ```typescript
     * import { TRACE } from '@one-touch/manager'
     * import { createGestureProfiler } from 'one-touch/devtools'
     * const profile = createGestureProfiler({ now: Date.now })
     * profile.start()
     * profile.trace({ kind: TRACE.input, type: 'start', contacts: 1, isFirst: true, timeStamp: 0 }) // Start timing the frame.
     * ```
     */
    trace(entry: GestureTrace) {
      if (enabled && !samples.truncated) {
        samples.trackDispatch(entry, now, maxFrames)
      }
    },
    /**
     * Stop timing before copying normalized contacts.
     * @param frame - Accepted frame corresponding to the latest input trace.
     * @example
     * ```typescript
     * import { createGesture } from 'one-touch'
     * import { createGestureProfiler } from 'one-touch/devtools'
     * const profile = createGestureProfiler({ now: Date.now })
     * profile.start()
     * const gesture = createGesture({ trace: profile.trace, onInput: frame => profile.onInput(frame) })
     * // Each accepted frame updates the recognition timings.
     * ```
     */
    onInput(frame: GestureFrame) {
      if (!enabled || samples.started === undefined) {
        return
      }

      const duration = now() - samples.started
      const delay = samples.started - frame.timeStamp

      samples.started = undefined

      recordInterval(samples.recognition, duration)

      // A programmatic cancellation reuses the previous timestamp.
      const syntheticCancel =
        frame.type === INPUT_TYPE.cancel && frame.rawEvent === undefined

      if (sharedTimeOrigin && !syntheticCancel) {
        recordInterval(samples.latency, delay)
      }

      recorder.onInput(frame)
      samples.frames++
    },
    /**
     * Freeze capture until the next start.
     * @returns A Recording with dispatch counts and millisecond summaries.
     * @example
     * ```typescript
     * import { createGestureProfiler } from 'one-touch/devtools'
     * const profile = createGestureProfiler({ now: Date.now })
     * profile.start()
     * profile.stop().metrics.dispatches // 0
     * ```
     */
    stop() {
      enabled = false
      const { truncated, dispatches, events, recognition, latency } = samples

      return {
        ...recorder.stop(),
        metrics: {
          truncated,
          dispatches,
          events: Object.fromEntries(events),
          recognitionMs: summarizeTimes(recognition),
          inputLatencyMs: summarizeTimes(latency),
        },
      }
    },
  }
}
