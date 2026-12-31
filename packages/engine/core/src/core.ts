import { INPUT_TYPE } from './constants.ts'
import { isFinitePoint, resolveFrame } from './session.ts'
import type {
  CoreGestureOptions,
  GestureFrame,
  GestureInput,
  TouchPoint,
  Point,
} from './types.ts'

/**
 * Create a session from the first contact until all contacts lift or input is cancelled.
 * @template TRaw - Native event type passed to callbacks.
 * @param options - Coordinate mapping and input subscription for this instance.
 * @returns Session input and lifecycle methods.
 * @example
 * ```typescript
 * import { createSession, INPUT_TYPE } from 'one-touch/core'
 * const gesture = createSession({ onInput: frame => console.log(frame.center) })
 * const point = { id: 0, x: 10, y: 20 }
 * gesture.feed({ type: INPUT_TYPE.start, timeStamp: 0, points: [point], changedPoints: [point] })
 * gesture.destroy()
 * ```
 */
export function createGesture<TRaw = unknown>(
  options: CoreGestureOptions<TRaw> = {},
) {
  let active: GestureFrame<TRaw> | undefined
  let isEnabled = true
  let isDestroyed = false
  let onInput = options.onInput
  const mapPoint = options.mapPoint

  function accept(input: GestureInput<TRaw>) {
    const frame = resolveFrame(input, active)

    if (frame) {
      active = frame.isLast ? undefined : frame
      onInput?.(frame)
    }

    return frame
  }

  function feed(input: GestureInput<TRaw>): GestureFrame<TRaw> | undefined {
    const canFeed = isEnabled && !isDestroyed

    if (!canFeed || (!active && input.type !== INPUT_TYPE.start)) {
      return undefined
    }

    return accept(prepareInput(input, mapPoint))
  }

  function cancel() {
    if (active) {
      // The active snapshot already uses mapped coordinates.
      accept({
        type: INPUT_TYPE.cancel,
        timeStamp: active.timeStamp,
        points: [],
        changedPoints: active.points,
      })
    }
  }

  return {
    /**
     * Process a complete snapshot. Cancellation ends the entire session.
     * @param input - Normalized touch input.
     * @returns The accepted frame, or undefined for ignored input.
     * @example
     * ```typescript
     * import { createGesture, INPUT_TYPE } from 'one-touch/core'
     * const point = { id: 0, x: 10, y: 20 }
     * createGesture().feed({ type: INPUT_TYPE.start, timeStamp: 0, points: [point], changedPoints: [point] })?.isFirst // true
     * ```
     */
    feed,
    /**
     * Cancel an active session at its latest timestamp. Idle sessions emit nothing.
     * @example
     * ```typescript
     * import { createGesture } from 'one-touch/core'
     * const gesture = createGesture()
     * gesture.cancel()
     * ```
     */
    cancel,
    /**
     * Get the active frame, or undefined while idle.
     * @example
     * ```typescript
     * import { createGesture } from 'one-touch/core'
     * createGesture().getState() // undefined
     * ```
     */
    getState: () => active,
    /**
     * Clear the session silently.
     * @example
     * ```typescript
     * import { createGesture } from 'one-touch/core'
     * createGesture().reset()
     * ```
     */
    reset() {
      active = undefined
    },
    /**
     * Cancel active input and pause processing.
     * @example
     * ```typescript
     * import { createGesture } from 'one-touch/core'
     * const gesture = createGesture()
     * gesture.disable()
     * ```
     */
    disable() {
      try {
        cancel()
      } finally {
        isEnabled = false
        active = undefined
      }
    },
    /**
     * Resume processing unless destroyed.
     * @example
     * ```typescript
     * import { createGesture } from 'one-touch/core'
     * const gesture = createGesture()
     * gesture.disable()
     * gesture.enable()
     * ```
     */
    enable() {
      if (!isDestroyed) {
        isEnabled = true
      }
    },
    /**
     * Silently release the session and permanently stop input.
     * @example
     * ```typescript
     * import { createGesture } from 'one-touch/core'
     * const gesture = createGesture()
     * gesture.destroy()
     * ```
     */
    destroy() {
      isDestroyed = true
      active = undefined
      onInput = undefined
    },
  }
}

/**
 * An independent gesture session.
 */
export type GestureInstance<TRaw = unknown> = ReturnType<
  typeof createGesture<TRaw>
>

/**
 * Transform both contact lists without mutating the source or copying metadata
 * from the mapper's return value.
 * @param input - Platform snapshot in viewport coordinates.
 * @param mapPoint - Conversion to a common interaction space.
 * @returns Snapshot used for geometry and recognition.
 */
function projectInput<TRaw>(
  input: GestureInput<TRaw>,
  mapPoint: (point: Point) => Point,
) {
  function project(point: TouchPoint) {
    const { x, y } = mapPoint({
      x: point.x,
      y: point.y,
    })

    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new RangeError('Invalid mapped coordinates')
    }

    return {
      ...point,
      x,
      y,
    }
  }

  return {
    ...input,
    points: input.points.map(project),
    changedPoints: input.changedPoints.map(project),
  }
}

/**
 * Reject malformed raw coordinates before invoking application mapping code.
 * @param input - Both lists may contribute to the frame center.
 * @param mapPoint - Optional projection applied after raw validation.
 * @returns The original input or its projected snapshot.
 */
function prepareInput<TRaw>(
  input: GestureInput<TRaw>,
  mapPoint: CoreGestureOptions<TRaw>['mapPoint'],
) {
  if (!Number.isFinite(input.timeStamp)) {
    throw new RangeError('Invalid timestamp')
  }

  if (
    !input.points.every(isFinitePoint)
    || !input.changedPoints.every(isFinitePoint)
  ) {
    throw new RangeError('Invalid coordinates')
  }

  return mapPoint ? projectInput(input, mapPoint) : input
}
