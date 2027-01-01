import { definePlugin, POINTER_COUNT } from '@one-touch/plugin'
import { GESTURE_EVENTS } from '../constants.ts'

/**
 * Observe crossings of the two-contact threshold even without motion.
 * @returns A recognizer with independent state for each manager.
 * @example
 * ```typescript
 * import {createMultiTouch} from 'one-touch/recognizers'
 * import {createManager} from 'one-touch/manager'
 * createManager({plugins:[createMultiTouch()],onMultiTouchStart:console.log})
 * ```
 */
export function createMultiTouch() {
  const events = GESTURE_EVENTS.multiTouch

  return definePlugin({
    name: 'multiTouch',
    events,
    meta: {
      tags: ['recognizer', 'multiTouch'],
    },
    setup({ emit, onReset }) {
      let isMulti = false

      onReset(() => {
        isMulti = false
      })

      return {
        onFrame(frame) {
          const next = frame.points.length >= POINTER_COUNT.pair

          if (next !== isMulti) {
            isMulti = next
            emit(next ? events[0] : events[1], frame)
          }
        },
      }
    },
  })
}
