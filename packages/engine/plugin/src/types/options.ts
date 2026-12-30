import type { AXIS, EDGE, POINTER_COUNT } from '../constants.ts'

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
  tap: { maxDuration?: number; tolerance?: number }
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
    threshold?: number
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
  swipe: { distance?: number; velocity?: number; maxDuration?: number }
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
 * Settings for explicitly registered recognizers.
 */
export interface AdvancedOptions {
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
  twoFingerTap: BuiltinOptions['tap']
  /**
   * Finger count and minimum motion per finger.
   */
  multiFingerSwipe: BuiltinOptions['swipe'] & {
    /**
     * Exact simultaneous finger count, at least two.
     * @default 2
     */
    pointers?: number
  }
  /**
   * Starting edge, boundary coordinate and inward swipe limits.
   */
  edgeSwipe: BuiltinOptions['swipe'] & {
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
