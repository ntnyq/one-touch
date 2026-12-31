import { INPUT_TYPE } from '@one-touch/core'
import type { GestureFrame } from '@one-touch/core'
import { getDistance } from '@one-touch/math'
import { defineRecognizer } from '@one-touch/plugin'
import type {
  AdvancedOptions,
  PluginContext,
  MotionEvent,
} from '@one-touch/plugin'
import { ADVANCED_DEFAULTS, GESTURE_EVENTS, PHASE_INDEX } from '../constants.ts'
import { createContact } from '../shared/contact.ts'
import { assertLimits } from '../shared/limits.ts'

/**
 * Count non-overlapping runs of nearby taps.
 * @param options - Recognition limits in input units and milliseconds.
 * @returns A reusable recognizer.
 * @example
 * ```typescript
 * import { createMultiTap } from 'one-touch/recognizers'
 * const plugin = createMultiTap({ count: 3 })
 * ```
 */
export function createMultiTap(options: AdvancedOptions['multiTap'] = {}) {
  const events = GESTURE_EVENTS.multiTap

  return defineRecognizer({
    name: events[0],
    events,
    options,
    setup({ options: settings, emit, fail }) {
      const { count, interval, radius, tolerance, maxDuration } =
        resolveTaps(settings)
      let previous: TapCandidate | undefined
      let tapCount = 0
      const contact = createContact()

      function reset() {
        previous = undefined
        tapCount = 0
        contact.reset()
      }

      return {
        shouldPreserveOnRelease: true,
        reset,
        onFrame(frame) {
          const sample = contact.readPress(frame)

          if (
            !sample
            || sample.isInterrupted
            || sample.offset > tolerance
            || frame.duration > maxDuration
          ) {
            reset()
            fail('Invalid tap')

            return
          }

          if (frame.isLast) {
            tapCount = isMatchingTap(previous, frame, interval, radius)
              ? tapCount + 1
              : 1
            previous = createTapCandidate(frame)

            if (tapCount === count) {
              reset()
              emit(events[0], sample.event)
            }
          }
        },
      }
    },
  })
}

/**
 * Drag on the second contact after a short tap.
 * @param options - Recognition limits in input units and milliseconds.
 * @returns A reusable recognizer.
 * @example
 * ```typescript
 * import { createDoubleTapPan } from 'one-touch/recognizers'
 * const plugin = createDoubleTapPan({ threshold: 5 })
 * ```
 */
export function createDoubleTapPan(
  options: AdvancedOptions['doubleTapPan'] = {},
) {
  const events = GESTURE_EVENTS.doubleTapPan

  return defineRecognizer({
    name: events[PHASE_INDEX.update],
    events,
    options,
    setup: trackDrag,
  })
}

/**
 * Keep the tap candidate across sessions until the second contact starts.
 * @param context - Per-manager settings and event dispatch.
 * @returns Single-contact drag hooks.
 */
function trackDrag(context: DoubleTapPanContext) {
  const { fail } = context
  const limits = resolveDragLimits(context.options)

  assertLimits(limits)
  const contact = createContact()
  let previous: TapCandidate | undefined
  let isSecondTap = false
  let isActive = false
  let isValidTap = false

  function reset() {
    previous = undefined
    isActive = false
    contact.reset()
  }

  const move = createMoveHandler(context, limits.threshold)

  return {
    shouldPreserveOnRelease: true,
    reset,
    onFrame(frame: GestureFrame) {
      const sample = contact.readPress(frame)

      if (frame.isFirst) {
        isSecondTap = isMatchingTap(
          previous,
          frame,
          limits.interval,
          limits.distance,
        )
        previous = undefined
        isValidTap = true
        isActive = false
      }

      if (!sample || sample.isInterrupted) {
        interruptDrag(context, isActive, sample)

        reset()

        return
      }

      isValidTap =
        isValidTap && isWithinTapLimits(sample.offset, frame.duration, limits)

      if (!isSecondTap && !isValidTap) {
        fail('Invalid first tap')
      } else if (frame.isLast) {
        previous = finishDrag(context, sample.event, isActive, isValidTap)
      } else if (isSecondTap && frame.type === INPUT_TYPE.move) {
        isActive = move(isActive, sample.event, sample.offset)
      }
    },
  }
}

/**
 * Match a release to another release or a second press.
 * @param previous - Previous qualifying release.
 * @param frame - Candidate frame.
 * @param interval - Maximum gap in milliseconds.
 * @param radius - Maximum distance in input units.
 * @returns Whether both matching limits hold.
 */
function isMatchingTap(
  previous: TapCandidate | undefined,
  frame: GestureFrame,
  interval: number,
  radius: number,
) {
  if (!previous) {
    return false
  }

  const gap = frame.timeStamp - previous.timeStamp

  return (
    gap >= 0
    && gap <= interval
    && getDistance(previous.center, frame.center) <= radius
  )
}

/**
 * Services for the second-contact drag lifecycle.
 */
type DoubleTapPanContext = PluginContext<
  'doubleTapPan',
  (typeof GESTURE_EVENTS.doubleTapPan)[number],
  unknown
>

/**
 * Emit start exactly once when motion reaches the threshold.
 * @param context - Lifecycle event sink.
 * @param threshold - Minimum displacement in input units.
 * @returns A movement handler reporting the new activation state.
 */
function createMoveHandler({ emit }: DoubleTapPanContext, threshold: number) {
  const events = GESTURE_EVENTS.doubleTapPan

  return (isActive: boolean, event: MotionEvent, offset: number) => {
    if (!isActive && offset >= threshold) {
      emit(events[PHASE_INDEX.start], event)
    }

    if (isActive || offset >= threshold) {
      emit(events[PHASE_INDEX.update], event)

      return true
    }

    return false
  }
}

/**
 * Resolve individual limits without discarding explicit zero values.
 * @param settings - Per-manager overrides.
 * @returns Effective drag settings.
 */
function resolveDragLimits(settings: AdvancedOptions['doubleTapPan'] = {}) {
  const defaults = ADVANCED_DEFAULTS.doubleTapPan

  const {
    interval = defaults.interval,
    distance = defaults.distance,
    tolerance = defaults.tolerance,
    maxDuration = defaults.maxDuration,
    threshold = defaults.threshold,
  } = settings

  return {
    interval,
    distance,
    tolerance,
    maxDuration,
    threshold,
  }
}

/**
 * Reject movement or duration beyond the first tap limits.
 * @param offset - Current distance from touch down.
 * @param duration - Elapsed milliseconds.
 * @param limits - Effective first tap limits.
 * @returns Whether the frame still qualifies.
 */
function isWithinTapLimits(
  offset: number,
  duration: number,
  limits: ReturnType<typeof resolveDragLimits>,
) {
  return offset <= limits.tolerance && duration <= limits.maxDuration
}

/**
 * Minimal matching history without native events or contact arrays.
 */
type TapCandidate = Pick<GestureFrame, 'timeStamp' | 'center'>

/**
 * Retain the release position and time for a subsequent press.
 * @param frame - Qualifying release.
 * @returns Fields used by the next match.
 */
function createTapCandidate({ timeStamp, center }: GestureFrame): TapCandidate {
  return {
    timeStamp,
    center,
  }
}

/**
 * Complete an active drag or retain a short release as the next first tap.
 * @param context - Event sink.
 * @param event - Release motion.
 * @param isActive - Whether drag activation occurred.
 * @param isValidTap - Whether the release qualifies as a new tap.
 * @returns The next tap candidate, if any.
 */
function finishDrag(
  { emit, fail }: DoubleTapPanContext,
  event: MotionEvent,
  isActive: boolean,
  isValidTap: boolean,
) {
  if (isActive) {
    emit(GESTURE_EVENTS.doubleTapPan[PHASE_INDEX.end], event)
  } else if (isValidTap) {
    return createTapCandidate(event)
  } else {
    fail('Missing second drag')
  }

  return undefined
}

/**
 * Only an active drag has a cancellation event.
 * @param context - Event sink.
 * @param isActive - Whether the drag started.
 * @param sample - Last available contact sample.
 */
function interruptDrag(
  { emit, fail }: DoubleTapPanContext,
  isActive: boolean,
  sample: { event: MotionEvent } | undefined,
) {
  if (isActive && sample) {
    emit(GESTURE_EVENTS.doubleTapPan[PHASE_INDEX.cancel], sample.event)
  } else {
    fail('Drag interrupted')
  }
}

/**
 * Capture validated multiTap options for this installation.
 * @param settings - Effective manager overrides.
 * @returns Resolved limits and tracking policy.
 */
function resolveTaps(settings: AdvancedOptions['multiTap'] | undefined) {
  const defaults = ADVANCED_DEFAULTS.multiTap

  const {
    count = defaults.count,
    interval = defaults.interval,
    distance: radius = defaults.distance,
    tolerance = defaults.tolerance,
    maxDuration = defaults.maxDuration,
  } = settings ?? {}

  assertLimits({
    maxDuration,
    tolerance,
    distance: radius,
    interval,
  })

  if (!Number.isSafeInteger(count) || count < 1) {
    throw new RangeError('Expected a positive tap count')
  }

  return {
    count,
    interval,
    radius,
    tolerance,
    maxDuration,
  }
}
