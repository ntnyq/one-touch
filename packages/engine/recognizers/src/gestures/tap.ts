import type { GestureFrame } from '@one-touch/core'
import { getDistance } from '@one-touch/math'
import { defineRecognizer } from '@one-touch/plugin'
import type {
  BuiltinOptions,
  PluginContext,
  PluginHooks,
} from '@one-touch/plugin'
import { GESTURE_DEFAULTS, GESTURE_EVENTS } from '../constants.ts'
import { createContact } from '../shared/contact.ts'
import { assertLimits, assertDelay } from '../shared/limits.ts'

/**
 * Match taps across sessions and delay single taps until the pair window expires.
 * @param options - Tap limits and optional double tap matching criteria.
 * @returns A plugin for immediate, single and double taps.
 * @example
 * ```typescript
 * import { createTap } from 'one-touch/recognizers'
 * const clicks = createTap({ maxDuration: 200, doubleTap: { interval: 250 } })
 * ```
 */
export function createTap(
  options: BuiltinOptions['tap']
    & Partial<Pick<BuiltinOptions, 'doubleTap'>> = {},
) {
  const events = GESTURE_EVENTS.tap

  return defineRecognizer({
    name: events[0],
    events,
    options,
    setup(context) {
      const settings: typeof options | undefined = context.options

      return createTapHooks(context, settings?.doubleTap ?? options.doubleTap)
    },
  })
}

/**
 * Retain a matching candidate across normal releases until the double tap window closes.
 * @param context - Per-manager plugin services.
 * @param doubleTap - Temporal and spatial matching limits.
 * @returns Frame and reset hooks.
 */
function createTapHooks<TRaw>(
  context: PluginContext<'tap', (typeof GESTURE_EVENTS.tap)[number], TRaw>,
  doubleTap: BuiltinOptions['doubleTap'] = {},
) {
  const { emit, schedule, isEventNeeded } = context
  const [tapEvent, singleTapEvent, doubleTapEvent] = GESTURE_EVENTS.tap

  const {
    interval = GESTURE_DEFAULTS.doubleTap.interval,
    distance: radius = GESTURE_DEFAULTS.doubleTap.distance,
  } = doubleTap

  assertDelay(interval)
  assertLimits({
    distance: radius,
  })
  let pendingTap: GestureFrame<TRaw> | undefined
  let stop: (() => void) | undefined

  const needsMatching = () =>
    isEventNeeded(singleTapEvent) || isEventNeeded(doubleTapEvent)

  function confirm(frame: GestureFrame<TRaw>) {
    const previous = pendingTap
    const gap = previous ? frame.timeStamp - previous.timeStamp : -1
    const isDoubleTap =
      previous !== undefined
      && gap >= 0
      && gap <= interval
      && getDistance(previous.center, frame.center) <= radius

    stop?.()
    pendingTap = undefined

    if (!isDoubleTap && needsMatching()) {
      pendingTap = frame
      stop = schedule(interval, () => {
        pendingTap = undefined
        emit(singleTapEvent, frame)
      })

      if (previous) {
        emit(singleTapEvent, previous)
      }
    }

    emit(tapEvent, frame)

    if (isDoubleTap) {
      emit(doubleTapEvent, frame)
    }
  }

  return trackTap(context, confirm, () => {
    stop?.()
    pendingTap = undefined
  })
}

/**
 * Reject invalid contacts until the next session starts.
 * @param context - Contact cache, limits and competition controls.
 * @param confirm - Submit a qualifying tap for matching.
 * @param clear - Discard pending taps on reset.
 * @returns Recognition hooks for the current manager.
 */
function trackTap<TRaw>(
  {
    getShared,
    fail,
    options: settings,
  }: PluginContext<'tap', (typeof GESTURE_EVENTS.tap)[number], TRaw>,
  confirm: (frame: GestureFrame<TRaw>) => void,
  clear: () => void,
): PluginHooks<TRaw> {
  const contact = getShared(createContact<TRaw>)
  const {
    maxDuration = GESTURE_DEFAULTS.tap.maxDuration,
    tolerance = GESTURE_DEFAULTS.tap.tolerance,
  } = settings ?? {}

  assertLimits({
    maxDuration,
    tolerance,
  })
  let isRejected = false

  return {
    reset() {
      clear()
      contact.reset()
    },
    onFrame(frame) {
      const sample = contact.readPress(frame)

      if (frame.isFirst) {
        isRejected = false
      } else if (isRejected) {
        return
      }

      if (!sample || sample.isInterrupted) {
        isRejected = true
        fail('Contact interrupted')

        return
      }

      const hasExceededTolerance = sample.offset > tolerance

      if (hasExceededTolerance || frame.duration > maxDuration) {
        isRejected = true
        fail(getTapFailure(hasExceededTolerance))

        return
      }

      if (
        frame.isLast
        && !sample.flags.hasLongPressed
        && !sample.flags.isPanning
      ) {
        confirm(sample.event)
      }
    },
  }
}

/**
 * Identify the first exceeded tap limit.
 * @param hasExceededTolerance - Whether displacement exceeded the configured tolerance.
 * @returns Reason reported to the debug trace.
 */
function getTapFailure(hasExceededTolerance: boolean) {
  return hasExceededTolerance
    ? 'Tap movement exceeded tolerance'
    : 'Tap duration exceeded limit'
}
