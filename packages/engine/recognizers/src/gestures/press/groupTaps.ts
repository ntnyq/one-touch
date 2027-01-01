import type { GestureFrame } from '@one-touch/core'
import { getCenter } from '@one-touch/math'
import { definePlugin } from '@one-touch/plugin'
import type { AdvancedOptions, GesturePlugin } from '@one-touch/plugin'
import { ADVANCED_DEFAULTS, GESTURE_EVENTS } from '../../constants.ts'
import {
  hasExceededGroupTolerance,
  resolveGroupOptions,
  trackGroup,
} from '../../shared/group.ts'
import type { TrackedContact } from '../../shared/group.ts'
import {
  assertTapCount,
  assertDuration,
  assertLimits,
} from '../../shared/limits.ts'
import { isMatchingTap, isOutsideTapDuration } from '../../shared/tap.ts'
import type { TapCandidate } from '../../shared/tap.ts'

/**
 * Count consecutive group taps using the final centroid of all participants.
 * @param options - Contact timing, tap count, release interval and center distance.
 * @returns A repeated group tap recognizer.
 * @example
 * ```typescript
 * import { createMultiFingerMultiTap } from 'one-touch/recognizers'
 * const doubleTap = createMultiFingerMultiTap({ pointers: 2, count: 2 })
 * ```
 */
export function createMultiFingerMultiTap(
  options: AdvancedOptions['multiFingerMultiTap'] = {},
): GesturePlugin<
  'multiFingerMultiTap',
  (typeof GESTURE_EVENTS.multiFingerMultiTap)[number],
  typeof ADVANCED_DEFAULTS.multiFingerMultiTap
> {
  const events = GESTURE_EVENTS.multiFingerMultiTap

  return definePlugin({
    name: events[0],
    events,
    meta: {
      tags: ['recognizer', 'press'],
    },
    defaults: ADVANCED_DEFAULTS.multiFingerMultiTap,
    resolveOptions: resolveGroupTapOptions,
    options,
    setup({ options: settings, emit, fail, onReset }) {
      const { count, interval, distance, tolerance, minDuration, maxDuration } =
        settings
      const { recordGroupTap, resetTapSequence } = createGroupTapSequence(
        count,
        interval,
        distance,
        frame => emit(events[0], frame),
      )
      const hooks = trackGroup(
        settings,
        {
          onReset,
          fail(reason) {
            resetTapSequence()
            fail(reason)
          },
        },
        (frame, contacts) => {
          if (
            frame.isHandoff === true
            || isOutsideTapDuration(frame, minDuration, maxDuration)
            || hasExceededGroupTolerance(contacts, tolerance)
          ) {
            return false
          }

          return !frame.isLast || recordGroupTap(frame, contacts)
        },
      )

      onReset(resetTapSequence)

      return {
        ...hooks,
        shouldPreserveOnRelease: true,
      }
    },
  })
}

/**
 * Validate each tap and the matching rules between releases.
 * @param settings - Per-manager tap settings.
 * @returns Timing, displacement and count limits.
 */
function resolveGroupTapOptions(
  settings: Required<NonNullable<AdvancedOptions['multiFingerMultiTap']>>,
) {
  const { count, interval, distance, tolerance, minDuration, maxDuration } =
    settings

  assertDuration(minDuration, maxDuration)
  assertLimits({
    interval,
    distance,
    tolerance,
    maxDuration,
  })

  assertTapCount(count)

  return resolveGroupOptions(settings)
}

/**
 * Retain only the previous centroid and release time between sessions.
 * @param count - Required consecutive taps.
 * @param interval - Largest release gap in milliseconds.
 * @param distance - Maximum centroid separation.
 * @param send - Deliver a completed run.
 * @returns Candidate tracker and reset function.
 */
function createGroupTapSequence(
  count: number,
  interval: number,
  distance: number,
  send: (frame: GestureFrame) => void,
) {
  let previous: TapCandidate | undefined
  let run = 0

  /**
   * Forget the previous group tap and restart the count.
   */
  function resetTapSequence() {
    previous = undefined
    run = 0
  }

  /**
   * Count consecutive group taps within the time and distance limits.
   * @returns `false` when the contacts have no center.
   */
  function recordGroupTap(frame: GestureFrame, contacts: TrackedContact[]) {
    const center = getCenter(contacts.map(contact => contact.last))

    if (!center) {
      return false
    }

    const candidate = {
      center,
      timeStamp: frame.timeStamp,
    }

    run = isMatchingTap(previous, candidate, interval, distance) ? run + 1 : 1
    previous = candidate

    if (run === count) {
      resetTapSequence()
      send({
        ...frame,
        center,
      })
    }

    return true
  }

  return {
    recordGroupTap,
    resetTapSequence,
  }
}
