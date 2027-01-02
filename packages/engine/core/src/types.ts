import type { Point } from '@one-touch/math'
import type { INPUT_TYPE, POINTER_CANCEL } from './constants.ts'

export type { Point } from '@one-touch/math'

/**
 * A contact tracked by its identifier.
 */
export interface TouchPoint extends Point {
  /**
   * Stable identifier from touch down to lift.
   */
  readonly id: number
  /**
   * Pressure reported by the device.
   */
  readonly pressure?: number
  /**
   * Pen orientation and barrel pressure on stylus samples.
   */
  readonly pen?: {
    /**
     * Tilt towards the horizontal axis in degrees.
     */
    readonly tiltX: number
    /**
     * Tilt towards the vertical axis in degrees.
     */
    readonly tiltY: number
    /**
     * Clockwise rotation around the pen axis in degrees.
     */
    readonly twist: number
    /**
     * Barrel pressure from -1 to 1.
     */
    readonly tangentialPressure: number
  }
}

/**
 * Phase of a touch event.
 */
export type InputType = (typeof INPUT_TYPE)[keyof typeof INPUT_TYPE]

/**
 * Touch snapshot in application coordinates.
 * @template TRaw - Native platform event type.
 */
export interface GestureInput<TRaw = unknown> {
  /**
   * Current input phase.
   */
  readonly type: InputType
  /**
   * Synthetic start continuing a drag from another manager. Skip tap and hold recognition.
   */
  readonly isHandoff?: boolean
  /**
   * Timestamp in milliseconds on a shared clock.
   */
  readonly timeStamp: number
  /**
   * All contacts still active after the change.
   */
  readonly points: readonly TouchPoint[]
  /**
   * Changed contacts, including those just lifted.
   */
  readonly changedPoints: readonly TouchPoint[]
  /**
   * Original event retained by the adapter.
   */
  readonly rawEvent?: TRaw
}

/**
 * Session snapshot in contact arrival order.
 */
export interface GestureFrame<TRaw = unknown> extends GestureInput<TRaw> {
  /**
   * Milliseconds since the first contact.
   */
  readonly duration: number
  /**
   * Mean contact position, falling back to lifted contacts or the previous center.
   */
  readonly center: Point
  /**
   * Whether this frame starts a session.
   */
  readonly isFirst: boolean
  /**
   * True when all contacts lift or the session is cancelled.
   */
  readonly isLast: boolean
}

/**
 * Input subscription for one gesture session.
 * @template TRaw - Native event type passed to the input callback.
 */
export interface CoreGestureOptions<TRaw = unknown> {
  /**
   * Retain surviving contacts on a scoped cancellation. Explicit cancel() always ends the session.
   * @default 'session'
   */
  pointerCancel?: (typeof POINTER_CANCEL)[keyof typeof POINTER_CANCEL]
  /**
   * Convert viewport coordinates before computing geometry. Identifiers and
   * pressure are preserved. Omit to keep the input coordinate system.
   */
  mapPoint?: (point: Point) => Point
  /**
   * Called synchronously for each accepted frame, including end and cancel.
   */
  onInput?: (frame: GestureFrame<TRaw>) => void
}
