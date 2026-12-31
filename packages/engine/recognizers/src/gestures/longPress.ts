import type { GestureFrame } from '@one-touch/core'
import { defineRecognizer } from '@one-touch/plugin'
import type {
  BuiltinOptions,
  PluginContext,
  PluginHooks,
} from '@one-touch/plugin'
import { GESTURE_DEFAULTS, GESTURE_EVENTS } from '../constants.ts'
import { createContact } from '../shared/contact.ts'
import { assertHold } from '../shared/limits.ts'

/**
 * Services and event names available to the long press recognizer.
 */
type LongPressContext<TRaw> = PluginContext<
  'longPress',
  (typeof GESTURE_EVENTS.longPress)[number],
  TRaw
>

/**
 * Recognize a stationary hold and suppress the corresponding tap.
 * @param options - Delay in milliseconds and movement tolerance.
 * @returns A long press plugin.
 * @example
 * ```typescript
 * import { createLongPress } from 'one-touch/recognizers'
 * const hold = createLongPress({ delay: 600 })
 * ```
 */
export function createLongPress(options: BuiltinOptions['longPress'] = {}) {
  const events = GESTURE_EVENTS.longPress

  return defineRecognizer({
    name: events[0],
    events,
    options,
    setup<TRaw>({
      getShared,
      isEventNeeded,
      fail,
      emit,
      schedule,
      options: settings,
    }: LongPressContext<TRaw>): PluginHooks<TRaw> {
      const contact = getShared(createContact<TRaw>)
      const {
        delay = GESTURE_DEFAULTS.longPress.delay,
        tolerance = GESTURE_DEFAULTS.longPress.tolerance,
      } = settings ?? {}

      assertHold(delay, tolerance)
      let stop: (() => void) | undefined
      let latest: GestureFrame<TRaw> | undefined

      function reset() {
        stop?.()
        latest = undefined
        contact.reset()
      }

      return {
        reset,
        onFrame(frame) {
          const sample = contact.readPress(frame)

          if (!sample) {
            fail('Contact interrupted')

            return
          }

          latest = frame

          if (
            sample.isInterrupted
            || frame.isLast
            || sample.offset > tolerance
          ) {
            stop?.()

            if (!contact.flags.hasLongPressed) {
              fail(getHoldFailure(sample.isInterrupted, frame.isLast))
            }
          } else if (frame.isFirst && isEventNeeded(events[0])) {
            stop = schedule(delay, () => {
              if (!latest || contact.flags.isPanning) {
                return
              }

              contact.flags.hasLongPressed = true
              emit(events[0], latest)
            })
          }
        },
      }
    },
  })
}

/**
 * Explain why the long press timer stopped.
 * @param isInterrupted - Whether contact identity or count changed.
 * @param isReleased - Whether all contacts lifted.
 * @returns Diagnostic reason for the current frame.
 */
function getHoldFailure(isInterrupted: boolean, isReleased: boolean) {
  if (isInterrupted) {
    return 'Contact interrupted'
  }

  return isReleased
    ? 'Released before long press'
    : 'Long press movement exceeded tolerance'
}
