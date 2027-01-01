import type { GestureFrame, Point } from '@one-touch/core'
import type { Matrix } from '@one-touch/math'
import type { AXIS, DIRECTION } from '../constants.ts'
import type { Axis } from './options.ts'

/**
 * Single-contact scale relative to the hold position.
 */
interface ZoomEvent<TRaw> extends PinchEvent<TRaw> {
  /**
   * Fixed focal point captured when the timer fires.
   */
  readonly origin: Point
}

/**
 * Dominant component of a displacement, or none at rest.
 */
type Direction = (typeof DIRECTION)[keyof typeof DIRECTION]

/**
 * Activated drag with the direction chosen before competition.
 */
interface PanEvent<TRaw> extends MotionEvent<TRaw> {
  /**
   * Current dominant axis, fixed when direction locking is enabled.
   */
  readonly axis: Exclude<Axis, typeof AXIS.auto>
  /**
   * Direction at the first axis decision.
   */
  readonly initialDirection: Direction
  /**
   * Only intentional pans emit events.
   */
  readonly isIntentional: true
}

/**
 * Contact center motion in input coordinates.
 */
export interface MotionEvent<TRaw = unknown> extends GestureFrame<TRaw> {
  /**
   * Displacement since the previous frame.
   */
  readonly delta: Point
  /**
   * Displacement since recognition tracking began.
   */
  readonly movement: Point
  /**
   * Average velocity since recognition tracking began in input units per millisecond.
   */
  readonly velocity: Point
  /**
   * Latest frame velocity in input units per millisecond.
   */
  readonly instantaneousVelocity: Point
  /**
   * Smoothed velocity for inertia in input units per millisecond.
   */
  readonly releaseVelocity: Point
  /**
   * Magnitude of instantaneousVelocity.
   */
  readonly speed: number
  /**
   * Direction of the latest frame delta.
   */
  readonly direction: Direction
}

/**
 * Scale relative to the current pair's initial separation.
 */
export interface PinchEvent<TRaw = unknown> extends GestureFrame<TRaw> {
  /**
   * Accumulated scale factor, initially one.
   */
  readonly scale: number
  /**
   * Factor since the previous frame.
   */
  readonly deltaScale: number
}

/**
 * Clockwise rotation in screen coordinates.
 */
export interface RotateEvent<TRaw = unknown> extends GestureFrame<TRaw> {
  /**
   * Accumulated degrees including complete turns.
   */
  readonly rotation: number
  /**
   * Shortest signed angle since the previous frame in degrees.
   */
  readonly deltaRotation: number
}

/**
 * Center motion for one uninterrupted pair of contacts.
 */
export type TwoFingerPanEvent<TRaw = unknown> = MotionEvent<TRaw>

/**
 * Combined motion with a stable mapping across contact changes.
 */
export interface TransformEvent<TRaw = unknown>
  extends MotionEvent<TRaw>, PinchEvent<TRaw>, RotateEvent<TRaw> {
  /**
   * Sum of center displacements excluding contact changes, identical to movement.
   */
  readonly translation: Point
  /**
   * Mapping from initial to current input coordinates.
   */
  readonly matrix: Matrix
}

/**
 * Preset and opt-in gesture events before module augmentation.
 */
export interface BuiltinEvents<TRaw = unknown> {
  /**
   * One closed turn measured at release.
   */
  circle: MotionEvent<TRaw> & {
    /**
     * Midpoint of the stroke bounds in input coordinates.
     */
    readonly circleCenter: Point
    /**
     * Mean of the half-width and half-height in input units.
     */
    readonly radius: number
    /**
     * Clockwise in coordinates with positive y pointing down.
     */
    readonly clockwise: boolean
  }
  /**
   * Directed template match at release.
   */
  pathGesture: MotionEvent<TRaw> & {
    /**
     * Travel in input units.
     */
    readonly pathLength: number
    /**
     * RMS distance between normalized samples.
     */
    readonly error: number
  }

  /**
   * Activation of hold zoom.
   */
  longPressZoomStart: ZoomEvent<TRaw>
  /**
   * Update to hold zoom.
   */
  longPressZoom: ZoomEvent<TRaw>
  /**
   * Final release sample for hold zoom.
   */
  longPressZoomEnd: ZoomEvent<TRaw>
  /**
   * Interrupted hold zoom.
   */
  longPressZoomCancel: ZoomEvent<TRaw>
  /**
   * Activation of fixed group transform.
   */
  multiFingerTransformStart: TransformEvent<TRaw>
  /**
   * Update to fixed group transform.
   */
  multiFingerTransform: TransformEvent<TRaw>
  /**
   * Final release sample for fixed group transform.
   */
  multiFingerTransformEnd: TransformEvent<TRaw>
  /**
   * Interrupted fixed group transform.
   */
  multiFingerTransformCancel: TransformEvent<TRaw>
  /**
   * Release at or above the filtered speed threshold.
   */
  flick: MotionEvent<TRaw>
  /**
   * First inward move reaching the threshold.
   */
  edgePanStart: MotionEvent<TRaw>
  /**
   * Motion after inward activation.
   */
  edgePan: MotionEvent<TRaw>
  /**
   * Release of an active edge drag.
   */
  edgePanEnd: MotionEvent<TRaw>
  /**
   * Interruption of an active edge drag.
   */
  edgePanCancel: MotionEvent<TRaw>
  /**
   * Latest drag sample at the stationary deadline.
   */
  panHold: MotionEvent<TRaw>
  /**
   * Last release of a matching group tap run.
   */
  multiFingerMultiTap: GestureFrame<TRaw>
  /**
   * First sample reaching the pressure threshold.
   */
  forcePress: GestureFrame<TRaw>

  /**
   * First frame with at least two active contacts.
   */
  multiTouchStart: GestureFrame<TRaw>
  /**
   * First frame returning below two contacts, including cancellation.
   */
  multiTouchEnd: GestureFrame<TRaw>
  /**
   * Final release in a matching tap run.
   */
  multiTap: GestureFrame<TRaw>
  /**
   * Last release of two overlapping taps.
   */
  twoFingerTap: GestureFrame<TRaw>
  /**
   * Final release after all required contacts overlapped.
   */
  multiFingerTap: GestureFrame<TRaw>
  /**
   * Latest full-group frame when the hold delay elapses.
   */
  multiFingerLongPress: GestureFrame<TRaw>
  /**
   * First move reaching the centroid threshold.
   */
  multiFingerPanStart: MotionEvent<TRaw>
  /**
   * Motion since the full group formed.
   */
  multiFingerPan: MotionEvent<TRaw>
  /**
   * First release from the active group.
   */
  multiFingerPanEnd: MotionEvent<TRaw>
  /**
   * Interruption or replacement of an active group.
   */
  multiFingerPanCancel: MotionEvent<TRaw>
  /**
   * Motion of the full contact group at release.
   */
  multiFingerSwipe: MotionEvent<TRaw>
  /**
   * Inward motion from the selected boundary.
   */
  edgeSwipe: MotionEvent<TRaw>
  /**
   * Latest contact snapshot at each repeat deadline.
   */
  pressRepeat: GestureFrame<TRaw>
  /**
   * Last contact sample when the hold delay expires.
   */
  longPressPanStart: MotionEvent<TRaw>
  /**
   * Movement from touch down after hold activation.
   */
  longPressPan: MotionEvent<TRaw>
  /**
   * Release of the held contact.
   */
  longPressPanEnd: MotionEvent<TRaw>
  /**
   * Interruption of an active hold drag.
   */
  longPressPanCancel: MotionEvent<TRaw>
  /**
   * First threshold crossing on the second contact.
   */
  doubleTapPanStart: MotionEvent<TRaw>
  /**
   * Movement from the second press.
   */
  doubleTapPan: MotionEvent<TRaw>
  /**
   * Release of the second contact after activation.
   */
  doubleTapPanEnd: MotionEvent<TRaw>
  /**
   * Interruption of the second-contact drag.
   */
  doubleTapPanCancel: MotionEvent<TRaw>

  /**
   * Runs immediately after each valid tap.
   */
  tap: GestureFrame<TRaw>
  /**
   * Runs once a double tap has been ruled out.
   */
  singleTap: GestureFrame<TRaw>
  /**
   * Runs when two taps match in time and space.
   */
  doubleTap: GestureFrame<TRaw>
  /**
   * Receives the latest frame after the hold delay.
   */
  longPress: GestureFrame<TRaw>
  /**
   * First move reaching the pan threshold.
   */
  panStart: PanEvent<TRaw>
  /**
   * Each pan move, including the first qualifying frame.
   */
  pan: PanEvent<TRaw>
  /**
   * Normal release after a pan.
   */
  panEnd: PanEvent<TRaw>
  /**
   * Pan interrupted by cancellation or another contact.
   */
  panCancel: PanEvent<TRaw>
  /**
   * Release matching the swipe thresholds.
   */
  swipe: MotionEvent<TRaw>
  /**
   * First move reaching the threshold.
   */
  pinchStart: PinchEvent<TRaw>
  /**
   * Each active move including the first qualifying move.
   */
  pinch: PinchEvent<TRaw>
  /**
   * Normal completion on release.
   */
  pinchEnd: PinchEvent<TRaw>
  /**
   * Interrupted by cancellation or an incompatible contact change.
   */
  pinchCancel: PinchEvent<TRaw>
  /**
   * First move reaching the threshold.
   */
  rotateStart: RotateEvent<TRaw>
  /**
   * Each active move including the first qualifying move.
   */
  rotate: RotateEvent<TRaw>
  /**
   * Normal completion on release.
   */
  rotateEnd: RotateEvent<TRaw>
  /**
   * Interrupted by cancellation or an incompatible contact change.
   */
  rotateCancel: RotateEvent<TRaw>
  /**
   * First move reaching the threshold.
   */
  twoFingerPanStart: TwoFingerPanEvent<TRaw>
  /**
   * Each active move including the first qualifying move.
   */
  twoFingerPan: TwoFingerPanEvent<TRaw>
  /**
   * Normal completion on release.
   */
  twoFingerPanEnd: TwoFingerPanEvent<TRaw>
  /**
   * Interrupted by cancellation or an incompatible contact change.
   */
  twoFingerPanCancel: TwoFingerPanEvent<TRaw>
  /**
   * First eligible frame.
   */
  transformStart: TransformEvent<TRaw>
  /**
   * Movement or continuous contact change.
   */
  transform: TransformEvent<TRaw>
  /**
   * Normal completion on release.
   */
  transformEnd: TransformEvent<TRaw>
  /**
   * Interrupted by cancellation or an incompatible contact change.
   */
  transformCancel: TransformEvent<TRaw>
}
