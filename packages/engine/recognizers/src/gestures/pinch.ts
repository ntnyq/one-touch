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
 * Recognize pinch with independent lifecycle callbacks.
 * @param options - Recognition thresholds or tracking limits.
 * @returns A pinch plugin.
 * @example
 * ```typescript
 * import { createPinch } from 'one-touch/recognizers'
 * const plugin = createPinch()
 * ```
 */
export function createPinch(options: BuiltinOptions['pinch'] = {}) {
  const events = GESTURE_EVENTS.pinch

  return defineRecognizer({
    name: events[PHASE_INDEX.update],
    events,
    options,
    setup<TRaw>({
      getShared,
      emit,
      options: settings,
    }: PluginContext<
      'pinch',
      (typeof events)[number],
      TRaw
    >): PluginHooks<TRaw> {
      const {
        minScale = GESTURE_DEFAULTS.pinch.minScale,
        maxScale = GESTURE_DEFAULTS.pinch.maxScale,
        threshold = GESTURE_DEFAULTS.pinch.threshold,
      } = settings ?? {}

      assertLimits({
        threshold,
        minScale,
        maxScale,
      })

      if (!Number.isFinite(minScale) || maxScale === 0 || minScale > maxScale) {
        throw new RangeError('Invalid pinch scale range')
      }

      let previous = 1

      return createPairHooks(
        getShared(createPair<TRaw>),
        (frame, event, isEnding) => {
          const scale = Math.max(minScale, Math.min(maxScale, event.scale))
          const payload = {
            ...frame,
            scale,
            deltaScale: scale / previous,
          }

          previous = isEnding ? 1 : scale

          return {
            canStart: Math.abs(scale - 1) >= threshold,
            send: phase => emit(events[phase], payload),
          }
        },
        () => {
          previous = 1
        },
      )
    },
  })
}
