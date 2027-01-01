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

  return definePlugin({
    name: events[PHASE_INDEX.update],
    events,
    meta: {
      tags: ['recognizer', 'movement'],
    },
    defaults: GESTURE_DEFAULTS.twoFingerPan,
    options,
    resolveOptions(settings) {
      const { threshold } = settings

      assertLimits({
        threshold,
      })

      return settings
    },
    setup: trackTwoFingerPan,
  })
}

/**
 * Track twoFingerPan with state isolated to this installation.
 * @param context - Resolved limits and manager services.
 * @returns Session hooks for the recognizer.
 */
function trackTwoFingerPan<TRaw>({
  getShared,
  onReset,
  emit,
  options: settings,
}: PluginContext<
  'twoFingerPan',
  (typeof GESTURE_EVENTS.twoFingerPan)[number],
  TRaw,
  Required<BuiltinOptions['twoFingerPan']>
>): PluginHooks<TRaw> {
  const events = GESTURE_EVENTS.twoFingerPan
  const { threshold } = settings

  return createPairHooks(
    getShared(createPair<TRaw>),
    onReset,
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
}
