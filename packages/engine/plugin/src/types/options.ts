import type { Point } from '@one-touch/core'
import type {
  AXIS,
  VELOCITY_MODE,
  DIRECTION,
  EDGE,
  POINTER_COUNT,
} from '../constants.ts'

/**
 * Automatic selection or a required pan axis.
 */
export type Axis = (typeof AXIS)[keyof typeof AXIS]

/**
 * Side from which a swipe travels inward.
 */
export type Edge = (typeof EDGE)[keyof typeof EDGE]

/**
 * Number of contacts accepted by a transform tracking limit.
 */
type PointerCount = (typeof POINTER_COUNT)[keyof typeof POINTER_COUNT]

/**
 * Default preset thresholds, independent of third-party declarations.
 */
export interface BuiltinOptions {
  /**
   * Maximum tap duration and offset. Defaults to 250 ms and 10 units.
   */
  tap: {
    /**
     * Minimum duration from first press to final release in milliseconds.
     * @default 0
     */
    minDuration?: number
    /**
     * Maximum duration in milliseconds.
     * @default 250
     */
    maxDuration?: number
    /**
     * Maximum travel of each finger in input units.
     * @default 10
     */
    tolerance?: number
  }
  /**
   * Maximum gap and distance between releases. Defaults to 300 ms and 24 units.
   */
  doubleTap: { interval?: number; distance?: number }
  /**
   * Hold delay and movement tolerance. Defaults to 500 ms and 10 units.
   */
  longPress: { delay?: number; tolerance?: number }
  /**
   * Minimum movement to start a pan. Defaults to 8 units.
   */
  pan: {
    /**
     * Minimum displacement in input units.
     * @default 8
     */
    threshold?: number | readonly [number, number]
    /**
     * Maximum initial deviation from the dominant axis in degrees (0–45).
     * @default 45
     */
    axisAngle?: number
    /**
     * Wait for a move at or after this elapsed time in milliseconds.
     * @default 0
     */
    activationDelay?: number
    /**
     * Maximum simultaneous contacts while tracking the original finger.
     * @default 1
     */
    maxPointers?: number
    /**
     * Start a fresh pan segment when multi-touch leaves one finger without a tracked primary.
     * @default false
     */
    resumeAfterMultiTouch?: boolean
    /**
     * Require travel beyond the tap tolerance before activating.
     * @default false
     */
    filterTaps?: boolean
    /**
     * Smoothing interval for release velocity in milliseconds. Zero disables smoothing.
     * @default 60
     */
    velocityWindow?: number
    /**
     * Required initial axis.
     * @default 'auto'
     */
    axis?: Axis
    /**
     * Displacement in input units before deciding the axis. Zero uses the activation threshold.
     * @default 0
     */
    axisThreshold?: number
    /**
     * Keep the first dominant axis while retaining raw coordinates.
     * @default false
     */
    shouldLockAxis?: boolean
  }
  /**
   * Minimum distance, minimum speed and maximum duration. Defaults to 30 units, 0.3 units/ms and 500 ms.
   */
  swipe: {
    /**
     * Speed estimate used for qualification without changing event fields.
     * @default 'average'
     */
    velocityMode?: (typeof VELOCITY_MODE)[keyof typeof VELOCITY_MODE]
    /**
     * Minimum cumulative displacement in input units.
     * @default 30
     */
    distance?: number
    /**
     * Minimum average speed in input units per millisecond.
     * @default 0.3
     */
    velocity?: number
    /**
     * Latest release in milliseconds.
     * @default 500
     */
    maxDuration?: number
    /**
     * Earliest release in milliseconds.
     * @default 0
     */
    minDuration?: number
    /**
     * Required dominant axis of total displacement.
     * @default 'auto'
     */
    axis?: Axis
    /**
     * Required direction of total displacement. Omit to allow all directions.
     */
    direction?: Exclude<
      (typeof DIRECTION)[keyof typeof DIRECTION],
      typeof DIRECTION.none
    >
    /**
     * Inclusive deviation from the dominant axis in degrees, from 0 to 45.
     * @default 45
     */
    maxAngle?: number
  }
  /**
   * Scale change needed to start pinching (0.02). Optional positive limits bound pinch output around 1.
   */
  pinch: { threshold?: number; minScale?: number; maxScale?: number }
  /**
   * Minimum absolute rotation in degrees. Defaults to 3.
   */
  rotate: { threshold?: number }
  /**
   * Minimum center displacement in input units. Defaults to 8.
   */
  twoFingerPan: { threshold?: number }
  /**
   * Track one to two contacts by default. Preserve accumulated motion across eligible contact changes by default.
   */
  transform: {
    /**
     * Minimum active contact count.
     * @default 1
     */
    minPointers?: PointerCount
    /**
     * Maximum active contact count.
     * @default 2
     */
    maxPointers?: PointerCount
    /**
     * Retain accumulated motion when the set of eligible contacts changes.
     * @default true
     */
    shouldPreserveMotion?: boolean
  }
}

/**
 * Timing constraints for overlapping contacts.
 */
interface GroupTiming {
  /**
   * Maximum milliseconds between the first and last press.
   * @default Infinity
   */
  maxPressInterval?: number
  /**
   * Maximum milliseconds between the first and last release.
   * @default Infinity
   */
  maxReleaseInterval?: number
}

/**
 * Settings for explicitly registered recognizers.
 */
export interface AdvancedOptions {
  /**
   * Single closed turn in either direction.
   */
  circle?: {
    /**
     * Minimum radius in input units.
     * @default 12
     */
    minRadius?: number
    /**
     * Maximum endpoint gap as a fraction of the radius.
     * @default 0.5
     */
    maxGap?: number
    /**
     * Maximum radial deviation as a fraction of the radius.
     * @default 0.18
     */
    maxDeviation?: number
  }
  /**
   * Match a directed single stroke.
   */
  pathGesture?: {
    /**
     * Ordered finite vertices with positive total length.
     */
    template: readonly Point[]
    /**
     * Minimum travel in input units.
     * @default 24
     */
    minLength?: number
    /**
     * Maximum RMS distance after normalization to unit length.
     * @default 0.06
     */
    maxError?: number
  }

  /**
   * Single-contact zoom after a stationary hold.
   */
  longPressZoom?: BuiltinOptions['longPress'] & {
    /**
     * Positive vertical distance that doubles scale when dragging up.
     * @default 100
     */
    distancePerDoubling?: number
  }
  /**
   * Transform a fixed group from full overlap until the first lift.
   */
  multiFingerTransform?: {
    /**
     * Exact contact count, at least two.
     * @default 3
     */
    pointers?: number
    /**
     * Maximum interval between first and last arrival in milliseconds.
     * @default Infinity
     */
    maxPressInterval?: number
  }
  /**
   * Minimum release speed in input units per millisecond.
   */
  flick?: Pick<BuiltinOptions['swipe'], 'velocity'>
  /**
   * Inward drag from a boundary strip.
   */
  edgePan?: Pick<AdvancedOptions['edgeSwipe'], 'edge' | 'boundary' | 'inset'>
    & BuiltinOptions['twoFingerPan']
  /**
   * Stationary interval after a single-contact drag.
   */
  panHold?: BuiltinOptions['longPress'] & BuiltinOptions['twoFingerPan']
  /**
   * Consecutive overlapping taps matched by group center.
   */
  multiFingerMultiTap?: AdvancedOptions['multiTap']
    & NonNullable<AdvancedOptions['multiFingerTap']>
  /**
   * Single-contact pressure activation.
   */
  forcePress?: {
    /**
     * Inclusive normalized pressure threshold, greater than zero and at most one.
     * @default 0.75
     */
    pressure?: number
  }
  /**
   * Consecutive taps and matching limits.
   */
  multiTap: BuiltinOptions['tap']
    & BuiltinOptions['doubleTap'] & {
      /**
       * Positive number of consecutive taps.
       * @default 3
       */
      count?: number
    }
  /**
   * Maximum duration and individual movement.
   */
  twoFingerTap: BuiltinOptions['tap'] & GroupTiming
  /**
   * Hold delay from full overlap and tolerance from each contact's origin.
   * Defaults to two contacts, 500 ms and 10 input units.
   */
  multiFingerLongPress?: BuiltinOptions['longPress']
    & Pick<AdvancedOptions['multiFingerSwipe'], 'pointers' | 'maxPressInterval'>
  /**
   * Exact contact count and per-contact tap limits.
   */
  multiFingerTap?: BuiltinOptions['tap']
    & GroupTiming
    & Pick<AdvancedOptions['multiFingerSwipe'], 'pointers' | 'maxPressInterval'>
  /**
   * Exact contact count and minimum centroid displacement.
   */
  multiFingerPan?: BuiltinOptions['twoFingerPan']
    & Pick<AdvancedOptions['multiFingerSwipe'], 'pointers' | 'maxPressInterval'>
  /**
   * Finger count and minimum motion per finger.
   */
  multiFingerSwipe: Pick<
    BuiltinOptions['swipe'],
    'distance' | 'velocity' | 'maxDuration'
  >
    & GroupTiming & {
      /**
       * Exact simultaneous finger count, at least two.
       * @default 2
       */
      pointers?: number
    }
  /**
   * Starting edge, boundary coordinate and inward swipe limits.
   */
  edgeSwipe: Pick<
    BuiltinOptions['swipe'],
    'distance' | 'velocity' | 'maxDuration'
  > & {
    /**
     * Starting side.
     * @default left
     */
    edge?: Edge

    /**
     * Edge coordinate along the swipe axis.
     * @default 0
     */
    boundary?: number

    /**
     * Width of the activation band in input units.
     * @default 24
     */
    inset?: number
  }
  /**
   * Initial delay, movement tolerance and repeat period in milliseconds.
   */
  pressRepeat: BuiltinOptions['longPress'] & {
    /**
     * Positive repeat period in milliseconds.
     * @default 100
     */
    interval?: number
  }
  /**
   * Hold delay and pre-activation movement tolerance.
   */
  longPressPan: BuiltinOptions['longPress']
  /**
   * First tap limits, second contact matching and drag threshold.
   */
  doubleTapPan: BuiltinOptions['tap']
    & BuiltinOptions['doubleTap']
    & Pick<BuiltinOptions['pan'], 'threshold'>
}
