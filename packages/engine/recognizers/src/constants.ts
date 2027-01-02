import { AXIS, VELOCITY_MODE, EDGE, POINTER_COUNT } from '@one-touch/plugin'
import type { AdvancedOptions, BuiltinOptions } from '@one-touch/plugin'

/**
 * Multi-contact motion needs uninterrupted input on both axes and during zoom.
 */
export const BLOCK_MULTI_TOUCH = Object.freeze({
  /**
   * Keep horizontal motion in the application.
   */
  panX: true,
  /**
   * Keep vertical motion in the application.
   */
  panY: true,
  /**
   * Track changes in finger separation.
   */
  pinchZoom: true,
})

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
   * Closed turn on release.
   */
  circle: ['circle'],
  /**
   * Template match on release.
   */
  pathGesture: ['pathGesture'],

  /**
   * Events emitted by longPressZoom.
   */
  longPressZoom: [
    'longPressZoomStart',
    'longPressZoom',
    'longPressZoomEnd',
    'longPressZoomCancel',
  ],
  /**
   * Events emitted by multiFingerTransform.
   */
  multiFingerTransform: [
    'multiFingerTransformStart',
    'multiFingerTransform',
    'multiFingerTransformEnd',
    'multiFingerTransformCancel',
  ],
  /**
   * Events emitted by edgePan.
   */
  edgePan: ['edgePanStart', 'edgePan', 'edgePanEnd', 'edgePanCancel'],
  /**
   * Events emitted by flick.
   */
  flick: ['flick'],
  /**
   * Events emitted by forcePress.
   */
  forcePress: ['forcePress'],
  /**
   * Events emitted by multiFingerMultiTap.
   */
  multiFingerMultiTap: ['multiFingerMultiTap'],
  /**
   * Events emitted by panHold.
   */
  panHold: ['panHold'],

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
   * Final release of a multi-finger tap.
   */
  multiFingerTap: ['multiFingerTap'],
  /**
   * Stationary hold of an exact contact group.
   */
  multiFingerLongPress: ['multiFingerLongPress'],
  /**
   * Lifecycle of a fixed group drag.
   */
  multiFingerPan: [
    'multiFingerPanStart',
    'multiFingerPan',
    'multiFingerPanEnd',
    'multiFingerPanCancel',
  ],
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
     * Earliest release in milliseconds.
     */
    minDuration: 0,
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
     * Allow diagonal starts up to the nearest axis.
     */
    axisAngle: 45,
    /**
     * Minimum elapsed time in milliseconds.
     */
    activationDelay: 0,
    /**
     * Cancel on the second contact by default.
     */
    maxPointers: POINTER_COUNT.single,
    /**
     * Require a new press after interrupted multi-touch by default.
     */
    resumeAfterMultiTouch: false,
    /**
     * Apply only the pan threshold by default.
     */
    filterTaps: false,
    /**
     * Release velocity smoothing interval in milliseconds.
     */
    velocityWindow: 60,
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
     * Compare speed over the entire gesture.
     */
    velocityMode: VELOCITY_MODE.average,
    /**
     * Earliest release in milliseconds.
     */
    minDuration: 0,
    /**
     * Accept either dominant axis.
     */
    axis: AXIS.auto,
    /**
     * Maximum deviation from the nearest axis in degrees.
     */
    maxAngle: 45,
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
  [K in keyof BuiltinOptions]: Required<Omit<BuiltinOptions[K], 'direction'>>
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
   * Minimum input radius and relative closure and radial tolerances.
   */
  circle: {
    minRadius: 12,
    maxGap: 0.5,
    maxDeviation: 0.18,
  },
  /**
   * Minimum input length and normalized RMS tolerance.
   */
  pathGesture: {
    minLength: 24,
    maxError: 0.06,
  },

  /**
   * Hold limits and vertical travel per factor of two.
   */
  longPressZoom: {
    ...GESTURE_DEFAULTS.longPress,
    distancePerDoubling: 100,
  },
  /**
   * Require three fingers with no arrival deadline.
   */
  multiFingerTransform: {
    pointers: 3,
    maxPressInterval: Infinity,
  },
  /**
   * Filtered release speed in input units per millisecond.
   */
  flick: {
    velocity: 0.5,
  },
  /**
   * Normalized pressure above the usual binary mouse value.
   */
  forcePress: {
    pressure: 0.75,
  },
  /**
   * Boundary, strip width and activation displacement in input units.
   */
  edgePan: {
    edge: EDGE.left,
    boundary: 0,
    inset: 24,
    threshold: 8,
  },
  /**
   * Activation displacement, stationary radius and delay in milliseconds.
   */
  panHold: {
    threshold: 8,
    tolerance: 4,
    delay: 500,
  },
  /**
   * Two group taps with unrestricted arrival and release windows.
   */
  multiFingerMultiTap: {
    ...GESTURE_DEFAULTS.tap,
    ...GESTURE_DEFAULTS.doubleTap,
    count: 2,
    pointers: 2,
    maxPressInterval: Infinity,
    maxReleaseInterval: Infinity,
  },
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
    /**
     * Unlimited arrival gap in milliseconds.
     */
    maxPressInterval: Infinity,
    /**
     * Unlimited release gap in milliseconds.
     */
    maxReleaseInterval: Infinity,
    ...GESTURE_DEFAULTS.tap,
  },
  /**
   * Hold delay in milliseconds and per-contact tolerance in input units.
   */
  multiFingerLongPress: {
    /**
     * Unlimited arrival gap in milliseconds.
     */
    maxPressInterval: Infinity,
    ...GESTURE_DEFAULTS.longPress,
    /**
     * Exact number of contacts required to start the timer.
     */
    pointers: POINTER_COUNT.pair,
  },
  /**
   * Simultaneous contacts and individual tap limits.
   */
  multiFingerTap: {
    /**
     * Unlimited arrival gap in milliseconds.
     */
    maxPressInterval: Infinity,
    /**
     * Unlimited release gap in milliseconds.
     */
    maxReleaseInterval: Infinity,
    ...GESTURE_DEFAULTS.tap,
    pointers: 2,
  },
  /**
   * Simultaneous contacts and centroid threshold in input units.
   */
  multiFingerPan: {
    /**
     * Unlimited arrival gap in milliseconds.
     */
    maxPressInterval: Infinity,
    ...GESTURE_DEFAULTS.twoFingerPan,
    pointers: 2,
  },
  /**
   * Finger count and minimum motion per finger.
   */
  multiFingerSwipe: {
    /**
     * Unlimited arrival gap in milliseconds.
     */
    maxPressInterval: Infinity,
    /**
     * Unlimited release gap in milliseconds.
     */
    maxReleaseInterval: Infinity,
    distance: GESTURE_DEFAULTS.swipe.distance,
    velocity: GESTURE_DEFAULTS.swipe.velocity,
    maxDuration: GESTURE_DEFAULTS.swipe.maxDuration,
    pointers: 2,
  },
  /**
   * Starting edge, boundary coordinate and inward swipe limits.
   */
  edgeSwipe: {
    distance: GESTURE_DEFAULTS.swipe.distance,
    velocity: GESTURE_DEFAULTS.swipe.velocity,
    maxDuration: GESTURE_DEFAULTS.swipe.maxDuration,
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
  [K in keyof AdvancedOptions]-?: Required<
    Omit<NonNullable<AdvancedOptions[K]>, 'template'>
  >
}
