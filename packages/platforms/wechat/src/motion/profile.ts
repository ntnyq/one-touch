import type { Engine, Surface, View } from '../types.ts'

/**
 * Nominal frame duration in milliseconds used to estimate missed frames.
 */
const EXPECTED_FRAME_INTERVAL_MS = 16

/**
 * Cap sample memory independently of the number of updates counted.
 */
const SAMPLE_LIMIT = 4096

/**
 * A capture spans renderer revisions and ends on explicit stop or detach.
 */
type Capture = {
  start: number
  writes: number
  calls: number
  inputs: number[]
  previews: WeakMap<View, number>
  inputToView: number[]
  latency: number[]
  intervals: number[]
  last?: number
}

/**
 * Keep profiling opt-in and local to the mounted instance.
 */
const captures = new WeakMap<Surface, Capture>()

/**
 * Summarize millisecond samples by nearest rank. Empty series have no percentiles.
 * @param values - Time intervals in milliseconds, sorted in place.
 * @returns Sample count and percentile timings in milliseconds, with null percentiles for an empty sample.
 */
function summarize(values: number[]) {
  values.sort((a, b) => a - b)
  const percentile = (rank: number) =>
    values[Math.ceil(values.length * rank) - 1] ?? null

  return {
    count: values.length,
    p50: percentile(0.5),
    p95: percentile(0.95),
    p99: percentile(0.99),
  }
}

/**
 * Count actual WXS calls received by the logic layer.
 * @param host - Mounted surface that owns the motion state.
 */
export function recordBridge(host: Surface) {
  const capture = captures.get(host)

  if (capture && !host.data.useJs) {
    capture.calls++
  }
}

/**
 * Measure synchronous recognition without including user callbacks.
 * @param host - Mounted surface that owns the motion state.
 * @param advance - Process one frame synchronously.
 * @returns The original recognition result, including when profiling is inactive.
 */
export function measureInput(
  host: Surface,
  advance: () => ReturnType<Engine['advance']>,
) {
  const capture = captures.get(host)

  if (!capture || capture.inputs.length >= SAMPLE_LIMIT) {
    return advance()
  }

  const start = Date.now()
  const result = advance()

  capture.inputs.push(Math.max(0, Date.now() - start))

  if (result && 'view' in result && !result.done) {
    capture.previews.set(result.view, start)
  }

  return result
}

/**
 * Track JS animation ticks separately from irregular touch events.
 * @param host - Mounted surface that owns the motion state.
 * @param first - Whether this tick starts a new sequence with no preceding interval.
 */
export function recordTick(host: Surface, first = false) {
  const capture = captures.get(host)

  if (!capture) {
    return
  }

  const now = Date.now()

  if (
    !first
    && capture.last !== undefined
    && capture.intervals.length < SAMPLE_LIMIT
  ) {
    capture.intervals.push(Math.max(0, now - capture.last))
  }

  capture.last = now
}

/**
 * Measure native setData completion without retaining pending callbacks after stop.
 * @param host - Mounted surface that owns the motion state.
 * @param patch - Fields to pass to the native setData call.
 * @param done - Optional callback after the native update completes.
 */
export function updateSurface(
  host: Surface,
  patch: Partial<Surface['data']>,
  done?: () => void,
) {
  const capture = captures.get(host)

  if (!capture) {
    host.setData(patch, done)

    return
  }

  capture.writes++
  const start = Date.now()

  host.setData(patch, () => {
    if (
      captures.get(host) === capture
      && capture.latency.length < SAMPLE_LIMIT
    ) {
      const now = Date.now()

      capture.latency.push(Math.max(0, now - start))
      const input = patch.preview
        ? capture.previews.get(patch.preview)
        : undefined

      if (input !== undefined) {
        capture.inputToView.push(Math.max(0, now - input))

        if (patch.preview) {
          capture.previews.delete(patch.preview)
        }
      }
    }

    done?.()
  })
}

/**
 * Release any unfinished capture on detach.
 * @param host - Mounted surface that owns the motion state.
 */
export function discardProfile(host: Surface) {
  captures.delete(host)
}

/**
 * Expose only start and stop on the native instance.
 */
export const profileMethods = {
  /**
   * Start a fresh capture for this component.
   * @example
   * ```typescript
   * import type { TransformInstance } from '@one-touch/wechat'
   * declare const photo: TransformInstance
   * photo.startProfile()
   * ```
   */
  startProfile(this: Surface) {
    captures.set(this, {
      start: Date.now(),
      writes: 0,
      calls: 0,
      inputs: [],
      inputToView: [],
      previews: new WeakMap(),
      latency: [],
      intervals: [],
    })
  },
  /**
   * End the current profiling interval.
   * @returns Counts and millisecond distributions for the capture, or null if no capture is active.
   * @example
   * ```typescript
   * import type { TransformInstance } from '@one-touch/wechat'
   * declare const photo: TransformInstance
   * const writes = photo.stopProfile()?.setData
   * ```
   */
  stopProfile(this: Surface) {
    const capture = captures.get(this)

    if (!capture) {
      return null
    }

    discardProfile(this)
    const duration = Math.max(0, Date.now() - capture.start)
    const { writes, calls, inputs, latency, intervals } = capture
    const missed = intervals.reduce(
      (sum, ms) =>
        sum + Math.max(0, Math.round(ms / EXPECTED_FRAME_INTERVAL_MS) - 1),
      0,
    )

    return {
      duration,
      setData: writes,
      bridgeCalls: calls,
      setDataPerSecond: duration ? (writes * 1000) / duration : null,
      bridgeCallsPerSecond: duration ? (calls * 1000) / duration : null,
      inputMs: summarize(inputs),
      inputToViewMs: summarize(capture.inputToView),
      setDataMs: summarize(latency),
      frameMs: summarize(intervals),
      missedFrameRatio: intervals.length
        ? missed / (missed + intervals.length)
        : null,
    }
  },
}
