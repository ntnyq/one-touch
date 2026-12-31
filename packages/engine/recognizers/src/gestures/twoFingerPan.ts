import { defineRecognizer } from '@one-touch/plugin'
import type {
  BuiltinOptions,
  PluginContext,
  PluginHooks,
} from '@one-touch/plugin'
import { GESTURE_DEFAULTS, GESTURE_EVENTS, PHASE_INDEX } from '../constants.ts'
import { assertLimits } from '../shared/limits.ts'
import { createPair, createPairHooks } from '../shared/multiTouch.ts'

/**
 * Recognize twoFingerPan with independent lifecycle callbacks.
 * @param options - Recognition thresholds or tracking limits.
 * @returns A twoFingerPan plugin.
 * @example
 * ```typescript
 * import { createTwoFingerPan } from 'one-touch/recognizers'
 * const plugin = createTwoFingerPan()
 * ```
 */
export function createTwoFingerPan(
  options: BuiltinOptions['twoFingerPan'] = {},
) {
  const events = GESTURE_EVENTS.twoFingerPan

  return defineRecognizer({
    name: events[PHASE_INDEX.update],
    events,
    options,
    setup<TRaw>({
      getShared,
      emit,
      options: settings,
    }: PluginContext<
      'twoFingerPan',
      (typeof events)[number],
      TRaw
    >): PluginHooks<TRaw> {
      const { threshold = GESTURE_DEFAULTS.twoFingerPan.threshold } =
        settings ?? {}

      assertLimits({
        threshold,
      })

      return createPairHooks(
        getShared(createPair<TRaw>),
        (
          frame,
          {
            movement,
            velocity,
            delta,
            instantaneousVelocity,
            releaseVelocity,
            speed,
            direction,
          },
        ) => {
          const payload = {
            ...frame,
            movement,
            velocity,
            delta,
            instantaneousVelocity,
            releaseVelocity,
            speed,
            direction,
          }

          return {
            canStart: Math.hypot(movement.x, movement.y) >= threshold,
            send: phase => emit(events[phase], payload),
          }
        },
      )
    },
  })
}
