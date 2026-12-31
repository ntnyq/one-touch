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
 * Recognize rotate with independent lifecycle callbacks.
 * @param options - Recognition thresholds or tracking limits.
 * @returns A rotate plugin.
 * @example
 * ```typescript
 * import { createRotate } from 'one-touch/recognizers'
 * const plugin = createRotate()
 * ```
 */
export function createRotate(options: BuiltinOptions['rotate'] = {}) {
  const events = GESTURE_EVENTS.rotate

  return defineRecognizer({
    name: events[PHASE_INDEX.update],
    events,
    options,
    setup<TRaw>({
      getShared,
      emit,
      options: settings,
    }: PluginContext<
      'rotate',
      (typeof events)[number],
      TRaw
    >): PluginHooks<TRaw> {
      const { threshold = GESTURE_DEFAULTS.rotate.threshold } = settings ?? {}

      assertLimits({
        threshold,
      })

      return createPairHooks(
        getShared(createPair<TRaw>),
        (frame, { rotation, deltaRotation }) => {
          const payload = {
            ...frame,
            rotation,
            deltaRotation,
          }

          return {
            canStart: Math.abs(rotation) >= threshold,
            send: phase => emit(events[phase], payload),
          }
        },
      )
    },
  })
}
