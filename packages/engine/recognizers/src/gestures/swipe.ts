import { defineRecognizer } from '@one-touch/plugin'
import type {
  BuiltinOptions,
  PluginContext,
  PluginHooks,
} from '@one-touch/plugin'
import { GESTURE_DEFAULTS, GESTURE_EVENTS } from '../constants.ts'
import { createContact } from '../shared/contact.ts'
import { assertLimits } from '../shared/limits.ts'

/**
 * Check displacement and average speed on release.
 * @param options - Distance, speed in units per millisecond and duration limits.
 * @returns A swipe plugin.
 * @example
 * ```typescript
 * import { createSwipe } from 'one-touch/recognizers'
 * const flick = createSwipe({ distance: 40 })
 * ```
 */
export function createSwipe(options: BuiltinOptions['swipe'] = {}) {
  const events = GESTURE_EVENTS.swipe

  return defineRecognizer({
    name: events[0],
    events,
    options,
    setup<TRaw>({
      getShared,
      fail,
      emit,
      options: settings,
    }: PluginContext<
      'swipe',
      (typeof events)[number],
      TRaw
    >): PluginHooks<TRaw> {
      const contact = getShared(createContact<TRaw>)
      const {
        distance = GESTURE_DEFAULTS.swipe.distance,
        velocity: minSpeed = GESTURE_DEFAULTS.swipe.velocity,
        maxDuration = GESTURE_DEFAULTS.swipe.maxDuration,
      } = settings ?? {}

      assertLimits({
        maxDuration,
        distance,
        velocity: minSpeed,
      })

      return {
        reset: contact.reset,
        onFrame(frame) {
          const sample = contact.read(frame)

          if (!sample || sample.isInterrupted || frame.duration > maxDuration) {
            fail(
              !sample || sample.isInterrupted
                ? 'Contact interrupted'
                : 'Swipe duration exceeded limit',
            )

            return
          }

          if (!frame.isLast) {
            return
          }

          const { movement, velocity, duration } = sample.event

          if (
            duration > 0
            && Math.hypot(movement.x, movement.y) >= distance
            && Math.hypot(velocity.x, velocity.y) >= minSpeed
          ) {
            emit(events[0], sample.event)
          } else {
            fail('Swipe distance, duration or speed outside limits')
          }
        },
      }
    },
  })
}
