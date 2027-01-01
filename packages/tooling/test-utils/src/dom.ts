import { INPUT_TYPE } from '@one-touch/core'
import { createActions } from './actions.ts'
import { createTestClock } from './clock.ts'
import { DEFAULT_PRESSURE, POINTER_EVENTS } from './constants.ts'
import { createTouchEvent } from './touch.ts'

/**
 * Structural target keeps the declarations usable without global DOM types.
 */
interface DOMTarget<E> {
  /**
   * Dispatch through the element's own event system.
   * @param event - Synthetic input event created for this target.
   * @returns False when a listener prevented the default action.
   */
  dispatchEvent(event: E): boolean
  /**
   * Use constructors from the element's window, including iframe documents.
   */
  ownerDocument: {
    defaultView: {
      Event: new (
        type: string,
        init: { bubbles: boolean; cancelable: boolean; composed: boolean },
      ) => E
      PointerEvent?: new (
        type: string,
        init: { bubbles: boolean; cancelable: boolean; composed: boolean },
      ) => E
    } | null
  }
}

/**
 * Dispatch bubbling synthetic events using the same feature check as bindGesture.
 * @param target - Bound element in a live document.
 * @param clock - Time source shared with the receiving manager.
 * @returns Controls for the caller-owned binding.
 * @example
 * ```typescript
 * import { createDOMDriver } from '@one-touch/test-utils/dom'
 * const driver = createDOMDriver(document.body)
 * driver.tap({x:10,y:20}) // dispatch press and release
 * driver.destroy()
 * ```
 */
export function createDOMDriver<E extends object>(
  target: DOMTarget<E>,
  clock = createTestClock(),
) {
  const view = target.ownerDocument.defaultView

  if (!view) {
    throw new Error('Missing DOM window')
  }

  const pointer = 'onpointerdown' in target
  const init = {
    bubbles: true,
    cancelable: true,
    composed: true,
  }

  /**
   * Set simulated event fields before dispatching the event.
   */
  function dispatchTimedEvent(event: E, fields: object) {
    // Native event fields can be read-only or absent in DOM emulators.
    for (const [key, value] of Object.entries(fields)) {
      Object.defineProperty(event, key, {
        value,
        configurable: true,
        enumerable: true,
      })
    }

    target.dispatchEvent(event)
  }

  return createActions(input => {
    if (!pointer) {
      const { type, ...fields } = createTouchEvent(input)

      dispatchTimedEvent(new view.Event(type, init), fields)

      return
    }

    const { type, timeStamp, changedPoints } = input
    const isRelease = type === INPUT_TYPE.end || type === INPUT_TYPE.cancel
    const EventClass = view.PointerEvent ?? view.Event

    for (const point of changedPoints) {
      const fields = {
        pointerId: point.id,
        pointerType: 'touch',
        clientX: point.x,
        clientY: point.y,
        pressure: isRelease ? 0 : (point.pressure ?? DEFAULT_PRESSURE),
        button: type === INPUT_TYPE.move ? -1 : 0,
        buttons: isRelease ? 0 : 1,
        timeStamp,
      }

      dispatchTimedEvent(
        new EventClass(POINTER_EVENTS[type], {
          ...init,
          ...fields,
        }),
        fields,
      )
    }
  }, clock)
}
