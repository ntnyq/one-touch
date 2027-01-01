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

  return definePlugin({
    name: events[PHASE_INDEX.update],
    events,
    meta: {
      tags: ['recognizer', 'transform'],
    },
    defaults: GESTURE_DEFAULTS.pinch,
    options,
    resolveOptions(settings) {
      const { minScale, maxScale, threshold } = settings

      assertLimits({
        threshold,
        minScale,
        maxScale,
      })

      if (!Number.isFinite(minScale) || maxScale === 0 || minScale > maxScale) {
        throw new RangeError('Invalid pinch scale range')
      }

      return settings
    },
    setup: trackPinch,
  })
}

/**
 * Track pinch with state isolated to this installation.
 * @param context - Resolved limits and manager services.
 * @returns Session hooks for the recognizer.
 */
function trackPinch<TRaw>({
  getShared,
  onReset,
  emit,
  options: settings,
}: PluginContext<
  'pinch',
  (typeof GESTURE_EVENTS.pinch)[number],
  TRaw,
  Required<BuiltinOptions['pinch']>
>): PluginHooks<TRaw> {
  const events = GESTURE_EVENTS.pinch
  const { minScale, maxScale, threshold } = settings
  let previous = 1

  return createPairHooks(
    getShared(createPair<TRaw>),
    onReset,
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
}
