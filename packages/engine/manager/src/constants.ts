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
   * Completed synchronous plugin operation.
   */
  lifecycle: 'lifecycle',
  /**
   * Event released by composition.
   */
  event: 'event',
  /**
   * Scalar measurement supplied by a plugin during dispatch.
   */
  debug: 'debug',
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
 * Session observer reserved by the manager.
 */
export const RESERVED_OPTIONS = {
  /**
   * Core input observer.
   */
  onInput: 'onInput',
} as const

/**
 * Plugin operations measured independently from logical gesture time.
 */
export const PHASE = {
  /**
   * Install and validate returned hooks.
   */
  setup: 'setup',
  /**
   * First frame.
   */
  onStart: 'onStart',
  /**
   * Movement frame.
   */
  onMove: 'onMove',
  /**
   * Normal final release.
   */
  onEnd: 'onEnd',
  /**
   * Interrupted contact sequence.
   */
  onCancel: 'onCancel',
  /**
   * General frame handler.
   */
  onFrame: 'onFrame',
  /**
   * Synchronous dependency listener.
   */
  subscription: 'subscription',
  /**
   * Scheduled callback at execution time.
   */
  timer: 'timer',
  /**
   * Session cleanup including registered callbacks.
   */
  reset: 'reset',
  /**
   * Installation cleanup including disposals.
   */
  destroy: 'destroy',
} as const

/**
 * Whether a measured operation returned or threw.
 */
export const OUTCOME = {
  /**
   * Returned normally.
   */
  success: 'success',
  /**
   * Threw synchronously.
   */
  error: 'error',
} as const

/**
 * Stable diagnostic codes for registration checks before installation.
 */
export const REGISTRATION_ERROR = {
  /**
   * The manager does not support the descriptor's protocol.
   */
  protocol: 'incompatible-protocol',
  /**
   * A name, event list, setup function or filter is invalid.
   */
  invalidPlugin: 'invalid-plugin',
  /**
   * Another registration already owns the name.
   */
  duplicatePlugin: 'duplicate-plugin',
  /**
   * An event key is empty or not a string.
   */
  invalidEvent: 'invalid-event',
  /**
   * The exact event key has already been declared.
   */
  duplicateEvent: 'duplicate-event',
  /**
   * Two distinct keys produce the same callback.
   */
  callbackConflict: 'callback-conflict',
  /**
   * A generated callback would replace the core input observer.
   */
  reservedCallback: 'reserved-callback',
  /**
   * A dependency list is not an array.
   */
  invalidDependencies: 'invalid-dependencies',
  /**
   * A reference is malformed or points to the consumer itself.
   */
  invalidDependency: 'invalid-dependency',
  /**
   * The same consumer lists a provider more than once.
   */
  duplicateDependency: 'duplicate-dependency',
  /**
   * A required provider is absent.
   */
  missingDependency: 'missing-dependency',
  /**
   * A dependency object differs from the registered object.
   */
  dependencyMismatch: 'dependency-mismatch',
  /**
   * The provider follows its consumer.
   */
  dependencyOrder: 'dependency-order',
  /**
   * A path through installed providers returns to its starting plugin.
   */
  dependencyCycle: 'dependency-cycle',
  /**
   * The mode or member list is invalid.
   */
  invalidRule: 'invalid-rule',
  /**
   * A group refers to an unregistered name.
   */
  unknownRecognizer: 'unknown-recognizer',
  /**
   * An observer without events cannot compete.
   */
  observerInRule: 'observer-in-rule',
  /**
   * A recognizer can occupy only one position across all groups.
   */
  repeatedRecognizer: 'repeated-recognizer',
} as const
