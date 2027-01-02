import { INPUT_TYPE } from '@one-touch/core'
import type { GestureFrame, Point } from '@one-touch/core'
import { definePlugin } from '@one-touch/plugin'
import type {
  AdvancedOptions,
  PluginContext,
  PluginHooks,
} from '@one-touch/plugin'
import {
  ADVANCED_DEFAULTS,
  GESTURE_EVENTS,
  PHASE_INDEX,
} from '../../constants.ts'
import { createContact } from '../../shared/contact.ts'
import { assertHold } from '../../shared/limits.ts'

/**
 * Keep the ratio between opposite scale limits finite by bounding it to 2 ** 1022.
 */
const MAX_SCALE_EXPONENT = 511

/**
 * Zoom around a stationary hold by dragging vertically.
 * @param options - Hold limits and input units per doubling.
 * @returns A single-contact zoom recognizer.
 * @example
 * ```typescript
 * import { createLongPressZoom } from 'one-touch/recognizers'
 * const zoom = createLongPressZoom({ delay: 400, distancePerDoubling: 80 })
 * ```
 */
export function createLongPressZoom(
  options: AdvancedOptions['longPressZoom'] = {},
) {
  const events = GESTURE_EVENTS.longPressZoom

  return definePlugin({
    name: events[PHASE_INDEX.update],
    events,
    meta: {
      tags: ['recognizer', 'transform'],
    },
    defaults: ADVANCED_DEFAULTS.longPressZoom,
    resolveOptions: resolveZoomOptions,
    options,
    setup: trackZoom,
  })
}

/**
 * Freeze the focal point at activation and ignore foreign contacts on cancellation.
 * @param context - Per-manager timing, contact state and event delivery.
 * @returns Hooks that discard pending holds on reset.
 */
function trackZoom<TRaw>(context: ZoomContext<TRaw>): PluginHooks<TRaw> {
  const { getShared, schedule, emit, fail, onReset, onDispose } = context
  const { delay, tolerance, distancePerDoubling } = context.options
  const contact = getShared(createContact<TRaw>)
  let stop: (() => void) | undefined
  let latest: GestureFrame<TRaw> | undefined
  let update: ReturnType<typeof startZoom<TRaw>> | undefined

  function reset() {
    stop?.()
    stop = undefined
    latest = undefined
    update = undefined
  }

  /**
   * Start zooming if the hold is still valid.
   */
  function activateZoom() {
    if (!latest || contact.flags.isPanning) {
      reset()
      fail('Hold interrupted before zoom')

      return
    }

    contact.flags.hasLongPressed = true
    update = startZoom(latest.center, distancePerDoubling, emit, reset)
    emit(GESTURE_EVENTS.longPressZoom[PHASE_INDEX.start], {
      ...latest,
      origin: latest.center,
      scale: 1,
      deltaScale: 1,
    })
  }

  onReset(reset)
  onDispose(reset)

  return {
    blockNative: {
      panY: true,
    },
    onFrame(frame) {
      if (frame.isFirst) {
        reset()
      } else if (!latest) {
        return
      }

      const sample = contact.readPress(frame)
      const interrupted = !sample || sample.isInterrupted

      if (update) {
        update(frame, interrupted)
      } else if (interrupted || frame.isLast || sample.offset > tolerance) {
        reset()
        fail('Hold interrupted before zoom')
      } else {
        latest = frame

        if (frame.isFirst) {
          stop = schedule(delay, activateZoom)
        }
      }
    },
  }
}

/**
 * Manager services for the four zoom phases.
 */
type ZoomContext<TRaw> = PluginContext<
  'longPressZoom',
  (typeof GESTURE_EVENTS.longPressZoom)[number],
  TRaw,
  Required<NonNullable<AdvancedOptions['longPressZoom']>>
>

/**
 * Capture valid settings before scheduling any timers.
 * @param options - Per-installation overrides.
 * @returns Resolved hold limits and scaling distance.
 */
function resolveZoomOptions(
  options: Required<NonNullable<AdvancedOptions['longPressZoom']>>,
) {
  const { delay, tolerance, distancePerDoubling } = options

  assertHold(delay, tolerance)

  if (!Number.isFinite(distancePerDoubling) || distancePerDoubling <= 0) {
    throw new RangeError('Expected a positive finite zoom distance')
  }

  return {
    delay,
    tolerance,
    distancePerDoubling,
  }
}

/**
 * Measure vertical travel from the focal point until release or cancellation.
 * @param origin - Position at activation.
 * @param distancePerDoubling - Input units per factor of two.
 * @param emit - Deliver a zoom event.
 * @param reset - Clear tracking before terminal callbacks.
 * @returns Active frame handler.
 */
function startZoom<TRaw>(
  origin: Point,
  distancePerDoubling: number,
  emit: ZoomContext<TRaw>['emit'],
  reset: () => void,
) {
  let scale = 1
  const events = GESTURE_EVENTS.longPressZoom

  return (frame: GestureFrame<TRaw>, interrupted: boolean) => {
    if (!interrupted && !frame.isLast && frame.type !== INPUT_TYPE.move) {
      return
    }

    const exponent = (origin.y - frame.center.y) / distancePerDoubling
    const next = interrupted
      ? scale
      : 2
        ** Math.max(-MAX_SCALE_EXPONENT, Math.min(MAX_SCALE_EXPONENT, exponent))
    const event = {
      ...frame,
      origin,
      scale: next,
      deltaScale: next / scale,
    }

    scale = next

    if (interrupted || frame.isLast) {
      reset()
      emit(events[interrupted ? PHASE_INDEX.cancel : PHASE_INDEX.end], event)
    } else {
      emit(events[PHASE_INDEX.update], event)
    }
  }
}
