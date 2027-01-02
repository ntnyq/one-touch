import { INPUT_TYPE } from '@one-touch/core'
import type { GestureFrame } from '@one-touch/core'
import { definePlugin } from '@one-touch/plugin'
import type {
  GesturePlugin,
  AdvancedOptions,
  PluginContext,
  MotionEvent,
} from '@one-touch/plugin'
import {
  ADVANCED_DEFAULTS,
  GESTURE_EVENTS,
  PHASE_INDEX,
} from '../../constants.ts'
import { createContact } from '../../shared/contact.ts'
import {
  assertTapCount,
  assertDuration,
  assertLimits,
} from '../../shared/limits.ts'
import { createDistanceCheck } from '../../shared/pan.ts'
import { isMatchingTap, isOutsideTapDuration } from '../../shared/tap.ts'
import type { TapCandidate } from '../../shared/tap.ts'

/**
 * Count non-overlapping runs of nearby taps. Install longPress first when
 * using both recognizers so an accepted hold clears the current run.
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

  return definePlugin({
    name: events[0],
    events,
    optional: [GESTURE_EVENTS.longPress[0]],
    meta: {
      tags: ['recognizer', 'press'],
    },
    defaults: ADVANCED_DEFAULTS.multiTap,
    resolveOptions: resolveMultiTapOptions,
    options,
    setup({ options: settings, emit, fail, onReset, subscribe }) {
      const { count, interval, radius, tolerance, minDuration, maxDuration } =
        settings
      let previous: TapCandidate | undefined
      let tapCount = 0
      const contact = createContact()

      function reset() {
        previous = undefined
        tapCount = 0
        contact.reset()
      }

      // A recognized hold interrupts the sequence even within the tap duration.
      subscribe(GESTURE_EVENTS.longPress[0], reset)
      onReset(reset)

      return {
        shouldPreserveOnRelease: true,
        blockNative: {
          doubleTapZoom: true,
        },
        onFrame(frame) {
          const sample = contact.readPress(frame)

          if (
            !sample
            || sample.isInterrupted
            || sample.offset > tolerance
            || isOutsideTapDuration(frame, minDuration, maxDuration)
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
): GesturePlugin<
  'doubleTapPan',
  (typeof GESTURE_EVENTS.doubleTapPan)[number],
  typeof ADVANCED_DEFAULTS.doubleTapPan
> {
  const events = GESTURE_EVENTS.doubleTapPan

  return definePlugin({
    name: events[PHASE_INDEX.update],
    events,
    meta: {
      tags: ['recognizer', 'press'],
    },
    defaults: ADVANCED_DEFAULTS.doubleTapPan,
    resolveOptions: resolveDragLimits,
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
  const limits = context.options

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

  context.onReset(reset)

  return {
    shouldPreserveOnRelease: true,
    blockNative: {
      panX: true,
      panY: true,
    },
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

      isValidTap = isValidTap && isWithinTapLimits(sample.offset, frame, limits)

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
 * Services for the second-contact drag lifecycle.
 */
type DoubleTapPanContext = PluginContext<
  'doubleTapPan',
  (typeof GESTURE_EVENTS.doubleTapPan)[number],
  unknown,
  ReturnType<typeof resolveDragLimits>
>

/**
 * Emit start exactly once when motion reaches the threshold.
 * @param context - Lifecycle event sink.
 * @param threshold - Minimum displacement in input units.
 * @returns A movement handler reporting the new activation state.
 */
function createMoveHandler(
  { emit }: DoubleTapPanContext,
  threshold: NonNullable<AdvancedOptions['doubleTapPan']['threshold']>,
) {
  const reached = createDistanceCheck(threshold)
  const events = GESTURE_EVENTS.doubleTapPan

  return (isActive: boolean, event: MotionEvent, offset: number) => {
    const ready = reached(event.movement, offset)

    if (!isActive && ready) {
      emit(events[PHASE_INDEX.start], event)
    }

    if (isActive || ready) {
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
function resolveDragLimits(
  settings: Required<NonNullable<AdvancedOptions['doubleTapPan']>>,
) {
  assertDuration(settings.minDuration, settings.maxDuration)
  assertLimits({
    distance: settings.distance,
    interval: settings.interval,
    tolerance: settings.tolerance,
  })

  return settings
}

/**
 * Reject movement or duration beyond the first tap limits.
 * @param offset - Current distance from touch down.
 * @param frame - Current contact duration and release status.
 * @param limits - Effective first tap limits.
 * @returns Whether the frame still qualifies.
 */
function isWithinTapLimits(
  offset: number,
  frame: GestureFrame,
  limits: ReturnType<typeof resolveDragLimits>,
) {
  return (
    offset <= limits.tolerance
    && !isOutsideTapDuration(frame, limits.minDuration, limits.maxDuration)
  )
}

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
function resolveMultiTapOptions(
  settings: Required<NonNullable<AdvancedOptions['multiTap']>>,
) {
  const {
    count,
    interval,
    distance: radius,
    tolerance,
    minDuration,
    maxDuration,
  } = settings

  assertDuration(minDuration, maxDuration)
  assertLimits({
    tolerance,
    distance: radius,
    interval,
  })

  assertTapCount(count)

  return {
    count,
    interval,
    radius,
    tolerance,
    minDuration,
    maxDuration,
  }
}
