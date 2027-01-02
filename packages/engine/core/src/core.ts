import { INPUT_TYPE, POINTER_CANCEL } from './constants.ts'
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
export function createSession<TRaw = unknown>(
  options: CoreGestureOptions<TRaw> = {},
) {
  let active: GestureFrame<TRaw> | undefined
  let isEnabled = true
  let isDestroyed = false
  let onInput = options.onInput
  const { mapPoint, retainContacts } = resolveSessionOptions(options)

  /**
   * Update the active session before notifying the input observer.
   * @returns The resolved frame, or `undefined` for ignored input.
   */
  function applyInputFrame(input: GestureInput<TRaw>) {
    const frame = resolveFrame(input, active, retainContacts)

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

    return applyInputFrame(prepareInput(input, mapPoint))
  }

  function cancel() {
    if (active) {
      // The active snapshot already uses mapped coordinates.
      applyInputFrame({
        type: INPUT_TYPE.cancel,
        timeStamp: active.timeStamp,
        points: [],
        changedPoints: active.points,
      })
    }
  }

  return {
    /**
     * Process a complete snapshot. Cancellation ends the entire session by default.
     * @param input - Normalized touch input.
     * @returns The accepted frame, or undefined for ignored input.
     * @example
     * ```typescript
     * import { createSession, INPUT_TYPE } from 'one-touch/core'
     * const point = { id: 0, x: 10, y: 20 }
     * createSession().feed({ type: INPUT_TYPE.start, timeStamp: 0, points: [point], changedPoints: [point] })?.isFirst // true
     * ```
     */
    feed,
    /**
     * Cancel an active session at its latest timestamp. Idle sessions emit nothing.
     * @example
     * ```typescript
     * import { createSession } from 'one-touch/core'
     * const gesture = createSession()
     * gesture.cancel()
     * ```
     */
    cancel,
    /**
     * Read the current session without advancing recognition.
     * @returns The most recent active frame, or undefined after release, cancellation or reset.
     * @example
     * ```typescript
     * import { createSession } from 'one-touch/core'
     * createSession().getState() // undefined
     * ```
     */
    getState: () => active,
    /**
     * Clear the session silently.
     * @example
     * ```typescript
     * import { createSession } from 'one-touch/core'
     * createSession().reset()
     * ```
     */
    reset() {
      active = undefined
    },
    /**
     * Cancel active input and pause processing.
     * @example
     * ```typescript
     * import { createSession } from 'one-touch/core'
     * const gesture = createSession()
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
     * import { createSession } from 'one-touch/core'
     * const gesture = createSession()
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
     * import { createSession } from 'one-touch/core'
     * const gesture = createSession()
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
  typeof createSession<TRaw>
>

/**
 * Transform both contact lists without mutating the source or copying metadata
 * from the mapper's return value.
 * @param input - Platform snapshot in viewport coordinates.
 * @param mapPoint - Conversion to a common interaction space.
 * @returns Snapshot used for geometry and recognition.
 */
function mapInputCoordinates<TRaw>(
  input: GestureInput<TRaw>,
  mapPoint: (point: Point) => Point,
) {
  /**
   * Map coordinates while preserving the contact identity.
   */
  function mapTouchPoint(point: TouchPoint) {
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
    points: input.points.map(mapTouchPoint),
    changedPoints: input.changedPoints.map(mapTouchPoint),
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

  return mapPoint ? mapInputCoordinates(input, mapPoint) : input
}

/**
 * Capture coordinate mapping and validate the scope before accepting input.
 * @param options - Session settings supplied by the caller.
 * @returns Fixed mapping and cancellation behavior for this session.
 */
function resolveSessionOptions<TRaw>(options: CoreGestureOptions<TRaw>) {
  const { mapPoint, pointerCancel = POINTER_CANCEL.session } = options

  if (!Object.values(POINTER_CANCEL).includes(pointerCancel)) {
    throw new RangeError('Invalid pointerCancel policy')
  }

  return {
    mapPoint,
    retainContacts: pointerCancel === POINTER_CANCEL.contact,
  }
}
