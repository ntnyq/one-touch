import { INPUT_TYPE } from '@one-touch/core'
import { definePlugin, POINTER_COUNT } from '@one-touch/plugin'
import type {
  BuiltinOptions,
  PluginContext,
  PluginHooks,
} from '@one-touch/plugin'
import {
  GESTURE_DEFAULTS,
  GESTURE_EVENTS,
  BLOCK_MULTI_TOUCH,
  PHASE_INDEX,
} from '../../constants.ts'
import { hasSameContacts, measureTransform } from '../../shared/geometry.ts'
import type { TransformEvent } from '../../types.ts'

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

  return definePlugin({
    name: events[PHASE_INDEX.update],
    events,
    meta: {
      tags: ['recognizer', 'transform'],
    },
    defaults: GESTURE_DEFAULTS.transform,
    resolveOptions: resolveTransformOptions,
    options,
    setup: trackTransform,
  })
}

/**
 * Track transform with state isolated to this installation.
 * @param context - Resolved limits and manager services.
 * @returns Session hooks for the recognizer.
 */
function trackTransform<TRaw>({
  emit,
  onReset,
  options: settings,
}: PluginContext<
  'transform',
  (typeof GESTURE_EVENTS.transform)[number],
  TRaw,
  Required<BuiltinOptions['transform']>
>): PluginHooks<TRaw> {
  const events = GESTURE_EVENTS.transform
  const { minPointers, maxPointers, shouldPreserveMotion } = settings
  let last: TransformEvent<TRaw> | undefined
  let start = 0

  onReset(() => {
    last = undefined
  })

  return {
    blockNative: {
      ...BLOCK_MULTI_TOUCH,
      pinchZoom: maxPointers > POINTER_COUNT.single,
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
}

/**
 * Capture validated transform options for this installation.
 * @param settings - Effective manager overrides.
 * @returns Resolved limits and tracking policy.
 */
function resolveTransformOptions(
  settings: Required<BuiltinOptions['transform']>,
) {
  const { minPointers, maxPointers, shouldPreserveMotion } = settings
  const counts = Object.values(POINTER_COUNT)

  if (
    !counts.includes(minPointers)
    || !counts.includes(maxPointers)
    || minPointers > maxPointers
    || typeof shouldPreserveMotion !== 'boolean'
  ) {
    throw new RangeError('Invalid transform tracking options')
  }

  return {
    minPointers,
    maxPointers,
    shouldPreserveMotion,
  }
}
