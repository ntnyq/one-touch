import { normalizeTouch, INPUT_TYPE } from '@one-touch/core'
import type {
  GestureInstance,
  InputType,
  TouchEventLike,
} from '@one-touch/core'

/**
 * Forward native or framework touch events to one component's session.
 * @template TRaw - Platform event type retained in rawEvent.
 * @param gesture - Session owned and destroyed by the component.
 * @returns Stable callbacks suitable for JSX props or individual template bindings.
 * @example
 * ```typescript
 * import { createGesture } from 'one-touch'
 * import { createTouchHandlers } from 'one-touch/miniprogram'
 * const gesture = createGesture()
 * const handlers = createTouchHandlers(gesture)
 * const point = { identifier: 1, clientX: 10, clientY: 5 }
 * handlers.onTouchStart({ timeStamp: 0, touches: [point], changedTouches: [point] })
 * gesture.destroy()
 * ```
 */
export function createTouchHandlers<TRaw>(gesture: GestureInstance<TRaw>) {
  /**
   * Create a platform touch handler for one input phase.
   */
  function createTouchHandler(type: InputType) {
    return (event: TRaw & TouchEventLike) => {
      const before = gesture.getState()
      const input = normalizeTouch(type, event, before?.points ?? [])

      if (type !== INPUT_TYPE.end && type !== INPUT_TYPE.cancel) {
        return gesture.feed(input)
      }

      try {
        return gesture.feed(input)
      } catch (error) {
        // A rejected release leaves stale contacts. An accepted partial lift
        // already has a new frame, even if its callback threw.
        if (before && gesture.getState() === before) {
          gesture.reset()
        }

        throw error
      }
    }
  }

  return {
    /**
     * Start or extend the session on touchstart.
     * @param event - Platform event with current and changed touches.
     * @returns The accepted frame, or undefined if the session ignored the input.
     * @example
     * ```typescript
     * import { createGesture } from 'one-touch'
     * import { createTouchHandlers } from 'one-touch/miniprogram'
     * const gesture = createGesture()
     * const handlers = createTouchHandlers(gesture)
     * const point = { identifier: 1, clientX: 10, clientY: 5 }
     * handlers.onTouchStart({ timeStamp: 0, touches: [point], changedTouches: [point] })
     * gesture.destroy()
     * ```
     */
    onTouchStart: createTouchHandler(INPUT_TYPE.start),
    /**
     * Update active positions on touchmove.
     * @param event - Platform event with current and changed touches.
     * @returns The accepted frame, or undefined if the session ignored the input.
     * @example
     * ```typescript
     * import { createGesture } from 'one-touch'
     * import { createTouchHandlers } from 'one-touch/miniprogram'
     * const gesture = createGesture()
     * const handlers = createTouchHandlers(gesture)
     * const point = { identifier: 1, clientX: 10, clientY: 5 }
     * handlers.onTouchStart({ timeStamp: 0, touches: [point], changedTouches: [point] })
     * point.clientX = 20
     * handlers.onTouchMove({ timeStamp: 10, touches: [point], changedTouches: [point] })
     * gesture.destroy()
     * ```
     */
    onTouchMove: createTouchHandler(INPUT_TYPE.move),
    /**
     * Lift the changed contacts on touchend.
     * @param event - Platform event with current and changed touches.
     * @returns The accepted frame, or undefined if the session ignored the input.
     * @example
     * ```typescript
     * import { createGesture } from 'one-touch'
     * import { createTouchHandlers } from 'one-touch/miniprogram'
     * const gesture = createGesture()
     * const handlers = createTouchHandlers(gesture)
     * const point = { identifier: 1, clientX: 10, clientY: 5 }
     * handlers.onTouchStart({ timeStamp: 0, touches: [point], changedTouches: [point] })
     * handlers.onTouchEnd({ timeStamp: 10, touches: [], changedTouches: [point] })
     * gesture.destroy()
     * ```
     */
    onTouchEnd: createTouchHandler(INPUT_TYPE.end),
    /**
     * Forward touchcancel according to the session cancellation policy.
     * @param event - Platform event with current and changed touches.
     * @returns The accepted frame, or undefined if the session ignored the input.
     * @example
     * ```typescript
     * import { createGesture } from 'one-touch'
     * import { createTouchHandlers } from 'one-touch/miniprogram'
     * const gesture = createGesture()
     * const handlers = createTouchHandlers(gesture)
     * const point = { identifier: 1, clientX: 10, clientY: 5 }
     * handlers.onTouchStart({ timeStamp: 0, touches: [point], changedTouches: [point] })
     * handlers.onTouchCancel({ timeStamp: 10, touches: [], changedTouches: [point] })
     * gesture.destroy()
     * ```
     */
    onTouchCancel: createTouchHandler(INPUT_TYPE.cancel),
  }
}
