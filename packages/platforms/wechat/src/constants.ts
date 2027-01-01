import type { InertiaOptions } from './types.ts'

/**
 * Axes used to route scrolling.
 */
export const SCROLL_AXIS = {
  /**
   * Horizontal displacement.
   */
  x: 'x',
  /**
   * Vertical displacement.
   */
  y: 'y',
} as const

/**
 * Native WeChat event names for each touch phase.
 */
export const TOUCH_EVENT = {
  /**
   * Contacts added.
   */
  start: 'touchstart',
  /**
   * Active contacts moved.
   */
  move: 'touchmove',
  /**
   * Contacts lifted.
   */
  end: 'touchend',
  /**
   * The platform interrupted the stream.
   */
  cancel: 'touchcancel',
} as const

/**
 * Operations supported by the scenario clock.
 */
export const SCENARIO_STEP = {
  /**
   * Replay recorded touch frames.
   */
  touch: 'touch',
  /**
   * Advance virtual time.
   */
  wait: 'wait',
  /**
   * Replace the viewport.
   */
  resize: 'resize',
  /**
   * Suspend the surface.
   */
  hide: 'hide',
  /**
   * Restore the surface.
   */
  show: 'show',
  /**
   * Invoke a method on the selected member.
   */
  command: 'command',
} as const

/**
 * Component methods available during scenario replay.
 */
export const SCENARIO_COMMAND = {
  /**
   * Restore the initial view.
   */
  reset: 'reset',
  /**
   * Cancel the active gesture.
   */
  cancel: 'cancel',
  /**
   * Stop motion at the current view.
   */
  stop: 'stop',
  /**
   * Set the scale around a focus point.
   */
  zoomTo: 'zoomTo',
  /**
   * Apply view fields immediately.
   */
  setTransform: 'setTransform',
  /**
   * Animate toward a target view.
   */
  animateTo: 'animateTo',
} as const

/**
 * Samples produced while advancing a release plan.
 */
export const REPLAY_PHASE = {
  /**
   * Intermediate motion sample.
   */
  animation: 'animation',
  /**
   * Final sample at the release endpoint.
   */
  settle: 'settle',
} as const

/**
 * Recognition outcomes reported by the motion engine.
 */
export const DECISION_TYPE = {
  /**
   * Accept the input stream.
   */
  activate: 'activate',
  /**
   * Reject the stream.
   */
  fail: 'fail',
  /**
   * Interrupt recognition.
   */
  cancel: 'cancel',
} as const

/**
 * Source of displacement passed to a parent scroller.
 */
export const HANDOFF_PHASE = {
  /**
   * Movement during contact.
   */
  drag: 'drag',
  /**
   * Deceleration after release.
   */
  inertia: 'inertia',
} as const

/**
 * Reasons for passing movement to a parent scroller.
 */
export const HANDOFF_REASON = {
  /**
   * Movement along the other axis.
   */
  direction: 'direction',
  /**
   * Movement beyond a local bound.
   */
  edge: 'edge',
} as const

/**
 * Interpolation used by an animated transform.
 */
export const ANIMATION_TYPE = {
  /**
   * Follow spring dynamics.
   */
  spring: 'spring',
  /**
   * Interpolate over the specified duration.
   */
  timing: 'timing',
} as const

/**
 * Initial content sizing relative to the viewport.
 */
export const FIT_MODE = {
  /**
   * Show the entire content.
   */
  contain: 'contain',
  /**
   * Fill the viewport, cropping overflow.
   */
  cover: 'cover',
  /**
   * Keep the original dimensions.
   */
  none: 'none',
} as const

/**
 * Policies for mirroring render-layer updates to component state.
 */
export const SYNC_MODE = {
  /**
   * Mirror contact boundaries and completion.
   */
  end: 'end',
  /**
   * Include recognition decisions.
   */
  decision: 'decision',
  /**
   * Throttle movement updates by elapsed time.
   */
  interval: 'interval',
  /**
   * Mirror each movement frame.
   */
  frame: 'frame',
} as const

/**
 * Policies for selecting a release target.
 */
export const SNAP_MODE = {
  /**
   * Choose the point nearest the projected destination.
   */
  nearest: 'nearest',
  /**
   * Prefer points ahead of the release position.
   */
  direction: 'direction',
  /**
   * Project the destination using release velocity.
   */
  velocity: 'velocity',
  /**
   * Choose the point nearest the release position.
   */
  mandatory: 'mandatory',
} as const

/**
 * Native renderer that supports the WeChat Worklet driver.
 */
export const SKYLINE_RENDERER = 'skyline'

/**
 * Initial transform settings shared by native components.
 */
export const VIEW_DEFAULTS = {
  /**
   * Initial magnification relative to the untransformed slot.
   */
  scale: 1,
  /**
   * Allow rotation around the two-contact midpoint when an origin is supplied.
   */
  rotatable: true,
  /**
   * Minimum spacing between optional move notifications, in milliseconds.
   */
  moveInterval: 16,
  /**
   * Default command animation duration in milliseconds.
   */
  duration: 300,
} as const satisfies {
  scale: number
  rotatable: boolean
  moveInterval: number
  duration: number
}

/**
 * Execution policies for native motion components.
 */
export const RENDER_MODE = {
  /**
   * Prefer WXS on WebView and Worklet on Skyline.
   */
  auto: 'auto',
  /**
   * Update the slot through setData.
   */
  js: 'js',
  /**
   * Apply styles directly in the render layer.
   */
  wxs: 'wxs',
  /**
   * Bind shared values to the Skyline view when available.
   */
  worklet: 'worklet',
} as const

/**
 * Event prefixes for the selectable motion recognizers.
 */
export const MOTION = {
  /**
   * Combine translation, scale and rotation.
   */
  transform: 'transform',
  /**
   * Translate one finger.
   */
  pan: 'pan',
  /**
   * Change only the magnification.
   */
  pinch: 'pinch',
  /**
   * Change only the angle.
   */
  rotate: 'rotate',
  /**
   * Detect a fast release without transforming the slot.
   */
  swipe: 'swipe',
} as const

/**
 * Ordered manager policies exposed by the native gesture component.
 */
export const COMPOSITION = {
  /**
   * First recognizer to emit wins.
   */
  race: 'race',
  /**
   * Earlier names have priority until they fail.
   */
  exclusive: 'exclusive',
  /**
   * Recognizers can emit together.
   */
  simultaneous: 'simultaneous',
} as const

/**
 * Scroll allocation order from the inner list to the outermost sheet.
 */
export const SCROLL_STRATEGY = {
  /**
   * Fill the list before its enclosing layers.
   */
  childFirst: 'child-first',
  /**
   * Fill the outermost layer first.
   */
  parentFirst: 'parent-first',
  /**
   * Ignore displacement perpendicular to the selected axis.
   */
  direction: 'direction',
  /**
   * Expand from outside in and collapse from inside out.
   */
  bidirectional: 'bidirectional',
} as const

/**
 * Defaults for the managed native scroll viewport.
 */
export const SCROLL_DEFAULTS = {
  /**
   * Vertical list with child-first propagation.
   */
  axis: SCROLL_AXIS.y,
  /**
   * Consume content movement before moving outer layers.
   */
  strategy: SCROLL_STRATEGY.childFirst,
  /**
   * Minimum displacement in client pixels before locking direction.
   */
  threshold: 6,
  /**
   * Visible height or width of the scroll viewport in pixels.
   */
  size: 240,
} as const satisfies {
  axis: (typeof SCROLL_AXIS)[keyof typeof SCROLL_AXIS]
  strategy: (typeof SCROLL_STRATEGY)[keyof typeof SCROLL_STRATEGY]
  threshold: number
  size: number
}

/**
 * Cross-container delivery modes. Distance preserves the legacy event shape.
 */
export const HANDOFF_MODE = {
  /**
   * Stop at the local edge.
   */
  none: 'none',
  /**
   * Forward signed overflow only.
   */
  distance: 'distance',
  /**
   * Continue decay on the receiving list.
   */
  momentum: 'momentum',
} as const

/**
 * Defaults for the coordinator's signed velocity samples.
 */
export const VELOCITY_DEFAULTS = {
  /**
   * Absolute speed cap in pixels per millisecond.
   */
  maxVelocity: 3,
  /**
   * Maximum sample age in milliseconds.
   */
  velocityWindow: 80,
} as const satisfies InertiaOptions

/**
 * Native preset dimensions and gesture thresholds in client pixels.
 */
export const PRESET_DEFAULTS = {
  /**
   * Minimum dominant displacement for paging or dismissal.
   */
  distance: 48,
  /**
   * Preview scale limit.
   */
  maxScale: 5,
  /**
   * Preview magnification after double tapping.
   */
  doubleTapScale: 3,
  /**
   * Width of the trailing actions in pixels.
   */
  rightWidth: 96,
  /**
   * Visible sheet heights in pixels.
   */
  snapPoints: [120, 360],
  /**
   * Minimum interval between periodic state mirrors in milliseconds.
   */
  syncInterval: 50,
} as const
