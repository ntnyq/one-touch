import { definePlugin } from '@one-touch/plugin'
import type {
  BuiltinOptions,
  PluginContext,
  PluginHooks,
} from '@one-touch/plugin'
import {
  GESTURE_DEFAULTS,
  GESTURE_EVENTS,
  PHASE_INDEX,
} from '../../constants.ts'
import { assertLimits } from '../../shared/limits.ts'
import { createPair, createPairHooks } from '../../shared/multiTouch.ts'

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

  return definePlugin({
    name: events[PHASE_INDEX.update],
    events,
    meta: {
      tags: ['recognizer', 'transform'],
    },
    defaults: GESTURE_DEFAULTS.rotate,
    options,
    resolveOptions(settings) {
      const { threshold } = settings

      assertLimits({
        threshold,
      })

      return settings
    },
    setup<TRaw>({
      getShared,
      onReset,
      emit,
      options: settings,
    }: PluginContext<
      'rotate',
      (typeof events)[number],
      TRaw,
      Required<BuiltinOptions['rotate']>
    >): PluginHooks<TRaw> {
      const { threshold } = settings

      return createPairHooks(
        getShared(createPair<TRaw>),
        onReset,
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
