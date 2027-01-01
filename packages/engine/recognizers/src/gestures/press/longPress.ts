import type { GestureFrame } from '@one-touch/core'
import { definePlugin } from '@one-touch/plugin'
import type { BuiltinOptions, PluginContext } from '@one-touch/plugin'
import { GESTURE_DEFAULTS, GESTURE_EVENTS } from '../../constants.ts'
import { createContact } from '../../shared/contact.ts'
import { assertHold } from '../../shared/limits.ts'

/**
 * Services and event names available to the long press recognizer.
 */
type LongPressContext<TRaw> = PluginContext<
  'longPress',
  (typeof GESTURE_EVENTS.longPress)[number],
  TRaw,
  Required<BuiltinOptions['longPress']>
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

  return definePlugin({
    name: events[0],
    events,
    meta: {
      tags: ['recognizer', 'press'],
    },
    defaults: GESTURE_DEFAULTS.longPress,
    options,
    resolveOptions(settings) {
      const { delay, tolerance } = settings

      assertHold(delay, tolerance)

      return settings
    },
    setup: trackLongPress,
  })
}

/**
 * Track longPress with state isolated to this installation.
 * @param context - Resolved limits and manager services.
 * @returns Session hooks for the recognizer.
 */
function trackLongPress<TRaw>({
  getShared,
  isEventNeeded,
  fail,
  emit,
  schedule,
  onReset,
  onDispose,
  options: settings,
}: LongPressContext<TRaw>) {
  const events = GESTURE_EVENTS.longPress
  const contact = getShared(createContact<TRaw>)
  const { delay, tolerance } = settings
  let stop: (() => void) | undefined
  let latest: GestureFrame<TRaw> | undefined

  function reset() {
    stop?.()
    stop = undefined
    latest = undefined
    contact.reset()
  }

  onReset(reset)
  onDispose(reset)

  return {
    extension: {
      /**
       * Whether a stationary contact still has a scheduled long press.
       */
      isPending: () => stop !== undefined,
    },
    onFrame(frame: GestureFrame<TRaw>) {
      const sample = contact.readPress(frame)

      if (!sample) {
        fail('Contact interrupted')

        return
      }

      latest = frame

      if (sample.isInterrupted || frame.isLast || sample.offset > tolerance) {
        stop?.()
        stop = undefined

        if (!contact.flags.hasLongPressed) {
          fail(getHoldFailure(sample.isInterrupted, frame.isLast))
        }
      } else if (frame.isFirst && isEventNeeded(events[0])) {
        stop = schedule(delay, () => {
          stop = undefined

          if (!latest || contact.flags.isPanning) {
            return
          }

          contact.flags.hasLongPressed = true
          emit(events[0], latest)
        })
      }
    },
  }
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
