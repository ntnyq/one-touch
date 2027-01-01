/**
 * Create isolated playback state. Each step receives elapsed milliseconds and
 * returns the completion time in milliseconds, or undefined while active.
 */
export type Timeline = () => (
  elapsed: number,
  isActive?: () => boolean,
) => number | undefined

/**
 * A one-shot asynchronous frame source using monotonically increasing milliseconds.
 */
export interface FrameScheduler {
  /**
   * Queue a callback and return its cancellation handle.
   */
  request: (callback: (time: number) => void) => number
  /**
   * Remove a pending callback by handle.
   */
  cancel: (handle: number) => void
}

/**
 * Playback hooks shared by individual motions and groups.
 */
export interface AnimationOptions {
  /**
   * Frame source.
   * @default Browser requestAnimationFrame and cancelAnimationFrame
   */
  scheduler?: FrameScheduler
  /**
   * Called once after natural completion.
   */
  onComplete?: () => void
  /**
   * Called once on explicit cancellation before completion.
   */
  onCancel?: () => void
}

/**
 * Motion sampler and update callback share the complete sample type.
 */
export interface PlaybackOptions<T> extends AnimationOptions {
  /**
   * Receive every sample, including the final one.
   */
  onUpdate: (sample: T) => void
}

/**
 * Structural contract shared by scalar and multidimensional motion samples.
 */
export interface AnimationSample {
  /**
   * Stop sampling after rendering this frame.
   */
  readonly isDone: boolean
}
