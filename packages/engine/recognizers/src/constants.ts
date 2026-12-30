import { AXIS, EDGE, POINTER_COUNT } from '@one-touch/plugin'
import type { AdvancedOptions, BuiltinOptions } from '@one-touch/plugin'

/**
 * Axis and movement decisions for a single pan session.
 */
export const PAN_INTENT = {
  /**
   * More movement is needed to select an axis or reach the threshold.
   */
  pending: 'pending',
  /**
   * The gesture may start or continue.
   */
  accepted: 'accepted',
  /**
   * The first dominant axis conflicts with the configured axis.
   */
  rejected: 'rejected',
} as const

/**
 * Events owned by each built-in recognizer.
 */
export const GESTURE_EVENTS = {
  /**
   * Contact count transitions independent of movement thresholds.
   */
  multiTouch: ['multiTouchStart', 'multiTouchEnd'],
  /**
   * Events emitted by doubleTapPan.
   */
  doubleTapPan: [
    'doubleTapPanStart',
    'doubleTapPan',
    'doubleTapPanEnd',
    'doubleTapPanCancel',
  ],
  /**
   * Events emitted by longPressPan.
   */
  longPressPan: [
    'longPressPanStart',
    'longPressPan',
    'longPressPanEnd',
    'longPressPanCancel',
  ],
  /**
   * Events emitted by pressRepeat.
   */
  pressRepeat: ['pressRepeat'],
  /**
   * Events emitted by edgeSwipe.
   */
  edgeSwipe: ['edgeSwipe'],
  /**
   * Events emitted by multiFingerSwipe.
   */
  multiFingerSwipe: ['multiFingerSwipe'],
  /**
   * Events emitted by twoFingerTap.
   */
  twoFingerTap: ['twoFingerTap'],
  /**
   * Events emitted by multiTap.
   */
  multiTap: ['multiTap'],
  /**
   * Events emitted by tap.
   */
  tap: ['tap', 'singleTap', 'doubleTap'],
  /**
   * Events emitted by longPress.
   */
  longPress: ['longPress'],
  /**
   * Events emitted by pan.
   */
  pan: ['panStart', 'pan', 'panEnd', 'panCancel'],
  /**
   * Events emitted by swipe.
   */
  swipe: ['swipe'],
  /**
   * Events emitted by pinch.
   */
  pinch: ['pinchStart', 'pinch', 'pinchEnd', 'pinchCancel'],
  /**
   * Events emitted by rotate.
   */
  rotate: ['rotateStart', 'rotate', 'rotateEnd', 'rotateCancel'],
  /**
   * Events emitted by twoFingerPan.
   */
  twoFingerPan: [
    'twoFingerPanStart',
    'twoFingerPan',
    'twoFingerPanEnd',
    'twoFingerPanCancel',
  ],
  /**
   * Events emitted by transform.
   */
  transform: ['transformStart', 'transform', 'transformEnd', 'transformCancel'],
} as const

/**
 * Recognition settings used when the caller omits individual options.
 */
export const GESTURE_DEFAULTS = {
  /**
   * Tap recognition limits.
   */
  tap: {
    /**
     * Maximum contact duration in milliseconds.
     */
    maxDuration: 250,
    /**
     * Maximum displacement in input units.
     */
    tolerance: 10,
  },
  /**
   * Matching limits for consecutive taps.
   */
  doubleTap: {
    /**
     * Maximum time between releases in milliseconds.
     */
    interval: 300,
    /**
     * Maximum distance between releases in input units.
     */
    distance: 24,
  },
  /**
   * Long press recognition limits.
   */
  longPress: {
    /**
     * Hold time in milliseconds before recognition.
     */
    delay: 500,
    /**
     * Maximum displacement in input units while waiting.
     */
    tolerance: 10,
  },
  /**
   * Single-finger pan activation.
   */
  pan: {
    /**
     * Accept either axis.
     */
    axis: AXIS.auto,
    /**
     * Zero defers the decision to the activation distance.
     */
    axisThreshold: 0,
    /**
     * Reevaluate the dominant axis after activation.
     */
    shouldLockAxis: false,
    /**
     * Minimum displacement in input units.
     */
    threshold: 8,
  },
  /**
   * Swipe recognition limits at release.
   */
  swipe: {
    /**
     * Minimum displacement in input units.
     */
    distance: 30,
    /**
     * Minimum speed in input units per millisecond.
     */
    velocity: 0.3,
    /**
     * Maximum duration in milliseconds.
     */
    maxDuration: 500,
  },
  /**
   * Pinch activation and output limits.
   */
  pinch: {
    /**
     * Lower bound of the reported scale.
     */
    minScale: 0,
    /**
     * Upper bound of the reported scale, unbounded by default.
     */
    maxScale: Infinity,
    /**
     * Minimum absolute change from the initial scale of 1.
     */
    threshold: 0.02,
  },
  /**
   * Rotation activation.
   */
  rotate: {
    /**
     * Minimum absolute rotation in degrees.
     */
    threshold: 3,
  },
  /**
   * Two-finger pan activation.
   */
  twoFingerPan: {
    /**
     * Minimum displacement of the contact center in input units.
     */
    threshold: 8,
  },
  /**
   * Transform tracking limits.
   */
  transform: {
    /**
     * Minimum number of active contacts.
     */
    minPointers: POINTER_COUNT.single,
    /**
     * Maximum number of active contacts.
     */
    maxPointers: POINTER_COUNT.pair,
    /**
     * Preserve accumulated motion across eligible contact changes.
     */
    shouldPreserveMotion: true,
  },
} as const satisfies {
  [K in keyof BuiltinOptions]: Required<BuiltinOptions[K]>
}

/**
 * Positions in the four-event lifecycle tuples in GESTURE_EVENTS.
 */
export const PHASE_INDEX = {
  /**
   * The recognizer activates.
   */
  start: 0,
  /**
   * An active gesture reports motion.
   */
  update: 1,
  /**
   * The gesture finishes normally.
   */
  end: 2,
  /**
   * Tracking is interrupted.
   */
  cancel: 3,
} as const

/**
 * Activation limits in input units, milliseconds and units per millisecond.
 */
export const ADVANCED_DEFAULTS = {
  /**
   * Consecutive taps and matching limits.
   */
  multiTap: {
    ...GESTURE_DEFAULTS.tap,
    ...GESTURE_DEFAULTS.doubleTap,
    count: 3,
  },
  /**
   * Maximum duration and individual movement.
   */
  twoFingerTap: {
    ...GESTURE_DEFAULTS.tap,
  },
  /**
   * Finger count and minimum motion per finger.
   */
  multiFingerSwipe: {
    ...GESTURE_DEFAULTS.swipe,
    pointers: 2,
  },
  /**
   * Starting edge, boundary coordinate and inward swipe limits.
   */
  edgeSwipe: {
    ...GESTURE_DEFAULTS.swipe,
    edge: EDGE.left,
    boundary: 0,
    inset: 24,
  },
  /**
   * Initial delay, movement tolerance and repeat period in milliseconds.
   */
  pressRepeat: {
    ...GESTURE_DEFAULTS.longPress,
    interval: 100,
  },
  /**
   * Hold delay and pre-activation movement tolerance.
   */
  longPressPan: {
    ...GESTURE_DEFAULTS.longPress,
  },
  /**
   * First tap limits, second contact matching and drag threshold.
   */
  doubleTapPan: {
    ...GESTURE_DEFAULTS.tap,
    ...GESTURE_DEFAULTS.doubleTap,
    threshold: GESTURE_DEFAULTS.pan.threshold,
  },
} as const satisfies {
  [K in keyof AdvancedOptions]: Required<AdvancedOptions[K]>
}
