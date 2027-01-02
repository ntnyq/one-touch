import { INPUT_TYPE, normalizeTouch } from '@one-touch/core'
import type { GestureInstance, InputType } from '@one-touch/core'

/**
 * React Native contact in root-view coordinates.
 */
interface NativeContact {
  /**
   * Native identifier, including numeric strings from older bridges.
   */
  readonly identifier: number | string
  /**
   * Horizontal position relative to the root view.
   */
  readonly pageX: number
  /**
   * Vertical position relative to the root view.
   */
  readonly pageY: number
  /**
   * Optional device pressure.
   */
  readonly force?: number | undefined
}

/**
 * Structural subset of a React Native GestureResponderEvent.
 */
export interface NativeTouchEvent {
  /**
   * Touch snapshot supplied to a View callback.
   */
  readonly nativeEvent: {
    /**
     * Native sample time in milliseconds.
     */
    readonly timestamp: number
    /**
     * Contacts still down.
     */
    readonly touches: readonly NativeContact[]
    /**
     * Contacts responsible for this dispatch.
     */
    readonly changedTouches: readonly NativeContact[]
  }
}

/**
 * Preserve root coordinates across child targets and let core validate each sample.
 * @param touch - Native contact.
 * @returns Contact in the shared adapter format.
 */
function toClientTouch({ identifier, pageX, pageY, force }: NativeContact) {
  return {
    identifier:
      typeof identifier === 'string' && identifier.trim() === ''
        ? Number.NaN
        : Number(identifier),
    clientX: pageX,
    clientY: pageY,
    ...(force === undefined
      ? {}
      : {
          force,
        }),
  }
}

/**
 * Forward View touch props to an existing session without claiming the responder.
 * @param gesture - Caller-owned session.
 * @returns Props for a React Native View.
 * @example
 * ```typescript
 * import { createGesture } from 'one-touch'
 * import { createNativeTouchHandlers } from 'one-touch/react-native'
 * const gesture = createGesture()
 * const handlers = createNativeTouchHandlers(gesture)
 * gesture.destroy()
 * ```
 */
export function createNativeTouchHandlers<TRaw>(
  gesture: GestureInstance<TRaw>,
) {
  /**
   * Create a platform touch handler for one input phase.
   */
  function createTouchHandler(type: InputType) {
    return (event: TRaw & NativeTouchEvent) => {
      const { timestamp, touches, changedTouches } = event.nativeEvent
      const before = gesture.getState()
      const input = normalizeTouch(
        type,
        {
          timeStamp: timestamp,
          touches: touches.map(toClientTouch),
          changedTouches: changedTouches.map(toClientTouch),
        },
        before?.points ?? [],
      )

      try {
        return gesture.feed({
          ...input,
          rawEvent: event,
        })
      } catch (error) {
        // A rejected release must not leave a retired identifier active.
        if (
          (type === INPUT_TYPE.end || type === INPUT_TYPE.cancel)
          && before
          && before === gesture.getState()
        ) {
          gesture.reset()
        }

        throw error
      }
    }
  }

  return {
    /**
     * Admit new contacts from this view.
     * @param event - View touch event.
     * @returns Accepted frame or undefined for ignored input.
     * @example
     * ```typescript
     * import { createGesture } from 'one-touch'
     * import { createNativeTouchHandlers } from 'one-touch/react-native'
     * const gesture = createGesture()
     * const handlers = createNativeTouchHandlers(gesture)
     * const point = { identifier: 1, pageX: 4, pageY: 2 }
     * handlers.onTouchStart({ nativeEvent: { timestamp: 0, touches: [point], changedTouches: [point] } })
     * gesture.destroy()
     * ```
     */
    onTouchStart: createTouchHandler(INPUT_TYPE.start),
    /**
     * Update the tracked coordinates.
     * @param event - View touch event.
     * @returns Accepted frame or undefined for ignored input.
     * @example
     * ```typescript
     * import { createGesture } from 'one-touch'
     * import { createNativeTouchHandlers } from 'one-touch/react-native'
     * const gesture = createGesture()
     * const handlers = createNativeTouchHandlers(gesture)
     * const point = { identifier: 1, pageX: 4, pageY: 2 }
     * handlers.onTouchStart({ nativeEvent: { timestamp: 0, touches: [point], changedTouches: [point] } })
     * handlers.onTouchMove({ nativeEvent: { timestamp: 20, touches: [point], changedTouches: [point] } })
     * gesture.destroy()
     * ```
     */
    onTouchMove: createTouchHandler(INPUT_TYPE.move),
    /**
     * Include lifted positions and retain surviving fingers.
     * @param event - View touch event.
     * @returns Accepted frame or undefined for ignored input.
     * @example
     * ```typescript
     * import { createGesture } from 'one-touch'
     * import { createNativeTouchHandlers } from 'one-touch/react-native'
     * const gesture = createGesture()
     * const handlers = createNativeTouchHandlers(gesture)
     * const point = { identifier: 1, pageX: 4, pageY: 2 }
     * handlers.onTouchStart({ nativeEvent: { timestamp: 0, touches: [point], changedTouches: [point] } })
     * handlers.onTouchEnd({ nativeEvent: { timestamp: 20, touches: [], changedTouches: [point] } })
     * gesture.destroy()
     * ```
     */
    onTouchEnd: createTouchHandler(INPUT_TYPE.end),
    /**
     * Forward interrupted contacts according to the session cancellation policy.
     * @param event - View touch event.
     * @returns Accepted frame or undefined for ignored input.
     * @example
     * ```typescript
     * import { createGesture } from 'one-touch'
     * import { createNativeTouchHandlers } from 'one-touch/react-native'
     * const gesture = createGesture()
     * const handlers = createNativeTouchHandlers(gesture)
     * const point = { identifier: 1, pageX: 4, pageY: 2 }
     * handlers.onTouchStart({ nativeEvent: { timestamp: 0, touches: [point], changedTouches: [point] } })
     * handlers.onTouchCancel({ nativeEvent: { timestamp: 20, touches: [], changedTouches: [point] } })
     * gesture.destroy()
     * ```
     */
    onTouchCancel: createTouchHandler(INPUT_TYPE.cancel),
  }
}
