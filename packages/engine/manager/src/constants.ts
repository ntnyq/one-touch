/**
 * Arbitration policies for a group of registered recognizers.
 */
export const COMPOSITION = {
  /**
   * Allow every recognizer to emit.
   */
  simultaneous: 'simultaneous',
  /**
   * Wait for higher priorities to fail.
   */
  exclusive: 'exclusive',
  /**
   * Commit the first activation.
   */
  race: 'race',
  /**
   * Require activation in declaration order.
   */
  sequence: 'sequence',
} as const

/**
 * Diagnostic records emitted during dispatch and cleanup.
 */
export const TRACE = {
  /**
   * Accepted frame before recognition.
   */
  input: 'input',
  /**
   * Event released by composition.
   */
  event: 'event',
  /**
   * Recognizer withdrawal or elimination.
   */
  failure: 'failure',
  /**
   * Session cleared.
   */
  reset: 'reset',
  /**
   * Manager disposed.
   */
  destroy: 'destroy',
} as const

/**
 * Registration that owns both tap and double-tap settings.
 */
export const TAP_PLUGIN = 'tap'

/**
 * Configuration keys owned by the manager, preset and platform bindings.
 */
export const RESERVED_OPTIONS = {
  /**
   * Ordered registration tuple.
   */
  plugins: 'plugins',
  /**
   * Timer service for the current manager.
   */
  clock: 'clock',
  /**
   * Dispatch diagnostic callback.
   */
  trace: 'trace',
  /**
   * Composition policies.
   */
  rules: 'rules',
  /**
   * Core input observer.
   */
  onInput: 'onInput',
  /**
   * Coordinate conversion shared by all recognizers.
   */
  mapPoint: 'mapPoint',
  /**
   * Tap matching limits supplied by the preset.
   */
  doubleTap: 'doubleTap',
  /**
   * Browser scrolling policy.
   */
  touchAction: 'touchAction',
} as const
