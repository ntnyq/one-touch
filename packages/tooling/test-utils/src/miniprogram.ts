import type { InputType } from '@one-touch/core'
import { createActions } from './actions.ts'
import { createTestClock } from './clock.ts'
import { createTouchEvent } from './touch.ts'

/**
 * Mini program callbacks for normalized input phases.
 */
const TOUCH_HANDLERS = {
  /**
   * Begin contact.
   */
  start: 'onTouchStart',
  /**
   * Update active contacts.
   */
  move: 'onTouchMove',
  /**
   * Release contacts.
   */
  end: 'onTouchEnd',
  /**
   * Interrupt the current sequence.
   */
  cancel: 'onTouchCancel',
} as const

/**
 * Component callbacks accepting synthetic touch events.
 */
type TouchHandlers = {
  [K in `onTouch${Capitalize<InputType>}`]: (
    event: ReturnType<typeof createTouchEvent>,
  ) => void
}

/**
 * Forward synthetic snapshots through the supplied mini program handlers.
 * @param handlers - Callbacks returned by createTouchHandlers.
 * @param clock - Share with the manager for timed recognition.
 * @returns Controls for a caller-owned binding.
 * @example
 * ```typescript
 * import { createMiniProgramDriver } from '@one-touch/test-utils/miniprogram'
 * import { createTouchHandlers } from 'one-touch/miniprogram'
 * import { createGesture } from 'one-touch'
 * const gesture = createGesture({onTap: console.log})
 * const driver = createMiniProgramDriver(createTouchHandlers(gesture))
 * driver.tap()
 * driver.destroy()
 * gesture.destroy()
 * ```
 */
export function createMiniProgramDriver(
  handlers: TouchHandlers,
  clock = createTestClock(),
) {
  return createActions(
    input => handlers[TOUCH_HANDLERS[input.type]](createTouchEvent(input)),
    clock,
  )
}

/**
 * Group subscriptions for one mini game event phase.
 * @returns Listener registration, dispatch and cleanup for one event channel.
 */
function createChannel() {
  const listeners = new Set<TouchHandlers['onTouchStart']>()

  function on(listener: TouchHandlers['onTouchStart']) {
    listeners.add(listener)
  }

  function off(listener: TouchHandlers['onTouchStart']) {
    listeners.delete(listener)
  }

  function emit(event: ReturnType<typeof createTouchEvent>) {
    for (const listener of listeners) {
      listener(event)
    }
  }

  return {
    on,
    off,
    emit,
    clear() {
      listeners.clear()
    },
  }
}

/**
 * Create an in-memory mini game host with listener-specific removal.
 * @param clock - Logical clock shared with the bound gesture.
 * @returns Input controls and a target for bindMiniGame.
 * @example
 * ```typescript
 * import { createMiniGameDriver } from '@one-touch/test-utils/miniprogram'
 * import { bindMiniGame } from 'one-touch/miniprogram'
 * import { createGesture } from 'one-touch'
 * const driver = createMiniGameDriver()
 * const gesture = createGesture({clock:driver.clock,onTap: console.log})
 * const unbind = bindMiniGame(driver.target,gesture)
 * driver.tap()
 * unbind()
 * driver.destroy()
 * gesture.destroy()
 * ```
 */
export function createMiniGameDriver(clock = createTestClock()) {
  const start = createChannel()
  const move = createChannel()
  const end = createChannel()
  const cancel = createChannel()
  const driver = createMiniProgramDriver(
    {
      onTouchStart: start.emit,
      onTouchMove: move.emit,
      onTouchEnd: end.emit,
      onTouchCancel: cancel.emit,
    },
    clock,
  )
  const { destroy } = driver

  return Object.assign(driver, {
    /**
     * In-memory event source for bindMiniGame.
     */
    target: {
      /**
       * Register a listener for synthetic touchstart events.
       * @param listener - Callback receiving simulated touchstart events.
       * @example
       * ```typescript
       * import { createMiniGameDriver } from '@one-touch/test-utils/miniprogram'
       * const driver = createMiniGameDriver()
       * driver.target.onTouchStart(console.log)
       * driver.press()
       * driver.destroy()
       * ```
       */
      onTouchStart: start.on,
      /**
       * Remove a previously registered listener for synthetic touchstart events.
       * @param listener - Original callback passed to onTouchStart.
       * @example
       * ```typescript
       * import { createMiniGameDriver } from '@one-touch/test-utils/miniprogram'
       * const driver = createMiniGameDriver()
       * driver.target.onTouchStart(console.log)
       * driver.target.offTouchStart(console.log)
       * driver.press()
       * driver.destroy()
       * ```
       */
      offTouchStart: start.off,
      /**
       * Register a listener for synthetic touchmove events.
       * @param listener - Callback receiving simulated touchmove events.
       * @example
       * ```typescript
       * import { createMiniGameDriver } from '@one-touch/test-utils/miniprogram'
       * const driver = createMiniGameDriver()
       * driver.target.onTouchMove(console.log)
       * driver.press()
       * driver.move({ x: 10 })
       * driver.destroy()
       * ```
       */
      onTouchMove: move.on,
      /**
       * Remove a previously registered listener for synthetic touchmove events.
       * @param listener - Original callback passed to onTouchMove.
       * @example
       * ```typescript
       * import { createMiniGameDriver } from '@one-touch/test-utils/miniprogram'
       * const driver = createMiniGameDriver()
       * driver.target.onTouchMove(console.log)
       * driver.target.offTouchMove(console.log)
       * driver.press()
       * driver.move({ x: 10 })
       * driver.destroy()
       * ```
       */
      offTouchMove: move.off,
      /**
       * Register a listener for synthetic touchend events.
       * @param listener - Callback receiving simulated touchend events.
       * @example
       * ```typescript
       * import { createMiniGameDriver } from '@one-touch/test-utils/miniprogram'
       * const driver = createMiniGameDriver()
       * driver.target.onTouchEnd(console.log)
       * driver.press()
       * driver.release()
       * driver.destroy()
       * ```
       */
      onTouchEnd: end.on,
      /**
       * Remove a previously registered listener for synthetic touchend events.
       * @param listener - Original callback passed to onTouchEnd.
       * @example
       * ```typescript
       * import { createMiniGameDriver } from '@one-touch/test-utils/miniprogram'
       * const driver = createMiniGameDriver()
       * driver.target.onTouchEnd(console.log)
       * driver.target.offTouchEnd(console.log)
       * driver.press()
       * driver.release()
       * driver.destroy()
       * ```
       */
      offTouchEnd: end.off,
      /**
       * Register a listener for synthetic touchcancel events.
       * @param listener - Callback receiving simulated touchcancel events.
       * @example
       * ```typescript
       * import { createMiniGameDriver } from '@one-touch/test-utils/miniprogram'
       * const driver = createMiniGameDriver()
       * driver.target.onTouchCancel(console.log)
       * driver.press()
       * driver.cancel()
       * driver.destroy()
       * ```
       */
      onTouchCancel: cancel.on,
      /**
       * Remove a previously registered listener for synthetic touchcancel events.
       * @param listener - Original callback passed to onTouchCancel.
       * @example
       * ```typescript
       * import { createMiniGameDriver } from '@one-touch/test-utils/miniprogram'
       * const driver = createMiniGameDriver()
       * driver.target.onTouchCancel(console.log)
       * driver.target.offTouchCancel(console.log)
       * driver.press()
       * driver.cancel()
       * driver.destroy()
       * ```
       */
      offTouchCancel: cancel.off,
    },
    /**
     * Cancel active contacts and remove all listeners from the target.
     * @example
     * ```typescript
     * import { createMiniGameDriver } from '@one-touch/test-utils/miniprogram'
     * const driver = createMiniGameDriver()
     * driver.destroy()
     * ```
     */
    destroy() {
      try {
        destroy()
      } finally {
        for (const group of [start, move, end, cancel]) {
          group.clear()
        }
      }
    },
  })
}
