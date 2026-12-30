import { INPUT_TYPE } from '@one-touch/core'
import { defineRecognizer } from '@one-touch/plugin'
import type {
  BuiltinOptions,
  PluginContext,
  PluginHooks,
} from '@one-touch/plugin'
import { GESTURE_DEFAULTS, GESTURE_EVENTS, PHASE_INDEX } from '../constants.ts'
import { hasSameContacts, measureTransform } from '../shared/geometry.ts'
import type { TransformEvent } from '../types.ts'

/**
 * Recognize transform with independent lifecycle callbacks.
 * @param options - Recognition thresholds or tracking limits.
 * @returns A transform plugin.
 * @example
 * ```typescript
 * import { createTransform } from 'one-touch/recognizers'
 * const plugin = createTransform()
 * ```
 */
export function createTransform(options: BuiltinOptions['transform'] = {}) {
  const events = GESTURE_EVENTS.transform

  return defineRecognizer({
    name: events[PHASE_INDEX.update],
    events,
    options,
    setup<TRaw>({
      emit,
      options: settings,
    }: PluginContext<
      'transform',
      (typeof events)[number],
      TRaw
    >): PluginHooks<TRaw> {
      const {
        minPointers = GESTURE_DEFAULTS.transform.minPointers,
        maxPointers = GESTURE_DEFAULTS.transform.maxPointers,
        shouldPreserveMotion = GESTURE_DEFAULTS.transform.shouldPreserveMotion,
      } = settings ?? {}
      let last: TransformEvent<TRaw> | undefined
      let start = 0

      return {
        reset() {
          last = undefined
        },
        onFrame(frame) {
          const count = frame.points.length
          const isEligible = count >= minPointers && count <= maxPointers

          if (
            last
            && (!isEligible
              || (!shouldPreserveMotion && !hasSameContacts(last, frame)))
          ) {
            const event = measureTransform(frame, last, frame.timeStamp - start)

            last = undefined
            emit(
              frame.type === INPUT_TYPE.end
                ? events[PHASE_INDEX.end]
                : events[PHASE_INDEX.cancel],
              event,
            )
          }

          if (!isEligible) {
            return
          }

          if (!last) {
            start = frame.timeStamp
            last = measureTransform(frame)
            emit(events[PHASE_INDEX.start], last)
          } else {
            last = measureTransform(frame, last, frame.timeStamp - start)
            emit(events[PHASE_INDEX.update], last)
          }
        },
      }
    },
  })
}
