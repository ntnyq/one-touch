import { INPUT_TYPE } from '@one-touch/core'
import type { GestureFrame, TouchPoint } from '@one-touch/core'
import { getDistance } from '@one-touch/math'
import type { PluginHooks } from '@one-touch/plugin'
import { ADVANCED_DEFAULTS, BLOCK_MULTI_TOUCH } from '../constants.ts'
import { assertLimits } from './limits.ts'

/**
 * Retain lifted positions for the final group centroid.
 */
export interface TrackedContact {
  /**
   * Position at first appearance.
   */
  first: TouchPoint
  /**
   * Most recent position, including the release.
   */
  last: TouchPoint
  /**
   * A released identifier cannot rejoin this session.
   */
  hasLifted: boolean
}

/**
 * Check each contact against its own origin, including lifted contacts.
 * @param contacts - Contacts tracked during this gesture.
 * @param tolerance - Maximum accepted movement in input units.
 * @returns Whether any contact moved beyond the limit.
 */
export function hasExceededGroupTolerance(
  contacts: readonly TrackedContact[],
  tolerance: number,
) {
  return contacts.some(
    ({ first, last }) => getDistance(first, last) > tolerance,
  )
}

/**
 * Validate fixed group membership and timing before allocating tracking state.
 * @param settings - Required contact count and timing windows in milliseconds.
 * @returns The validated settings with recognizer-specific fields intact.
 */
export function resolveGroupOptions<
  T extends {
    pointers: number
    maxPressInterval: number
    maxReleaseInterval?: number
  },
>(settings: T) {
  if (!Number.isSafeInteger(settings.pointers) || settings.pointers < 2) {
    throw new RangeError('Expected at least two contacts')
  }

  const {
    maxPressInterval,
    maxReleaseInterval = ADVANCED_DEFAULTS.multiFingerTap.maxReleaseInterval,
  } = settings

  assertLimits({
    maxPressInterval,
    maxReleaseInterval,
  })

  return settings
}

/**
 * Require simultaneous participation before the first release.
 * @param timing - Exact contact count and optional arrival and release windows in milliseconds.
 * @param lifecycle - Register cleanup and report rejection to composition rules.
 * @param accept - Process a snapshot and call stop on completion or return false on rejection.
 * @param clear - Release recognizer state on reset.
 * @returns Hooks isolated to one manager.
 */
export function trackGroup<TRaw = unknown>(
  timing: {
    pointers: number
    maxPressInterval: number
    maxReleaseInterval?: number
  },
  {
    onReset,
    fail,
  }: {
    /**
     * Register contact and timing cleanup.
     */
    onReset: (run: () => void) => void
    /**
     * Report a rejected group with its final frame.
     */
    fail: (reason: string, frame: GestureFrame<TRaw>) => void
  },
  accept: (
    frame: GestureFrame<TRaw>,
    contacts: TrackedContact[],
    stop: () => void,
  ) => boolean,
  clear?: () => void,
): PluginHooks<TRaw> {
  const count = timing.pointers

  const window = createGroupTimingWindow(timing)
  const group = new Map<number, TrackedContact>()
  let isStopped = false

  function stop() {
    isStopped = true
  }

  function reset() {
    clear?.()
    window.reset()
    group.clear()
    isStopped = false
  }

  onReset(reset)

  return {
    onFrame(frame) {
      if (frame.isFirst) {
        reset()
      }

      if (isStopped) {
        return
      }

      if (
        !window.accepts(frame, group.size)
        || frame.type === INPUT_TYPE.cancel
        || !updateTrackedContacts(group, frame, count)
        || !accept(frame, [...group.values()], stop)
      ) {
        stop()
        fail('Invalid contact group or motion', frame)
      }
    },
  }
}

/**
 * Retain all participants and reject substitutions during staggered lifts.
 * @param group - Contact history for this session.
 * @param frame - Current snapshot.
 * @param count - Required simultaneous contacts.
 * @returns Whether tracking may continue.
 */
function updateTrackedContacts(
  group: Map<number, TrackedContact>,
  frame: GestureFrame,
  count: number,
) {
  const active = new Map(frame.points.map(point => [point.id, point]))

  for (const [id, contact] of group) {
    if (!active.has(id) && !contact.hasLifted) {
      if (frame.type !== INPUT_TYPE.end || group.size !== count) {
        return false
      }

      contact.hasLifted = true
      contact.last =
        frame.changedPoints.find(point => point.id === id) ?? contact.last
    }
  }

  for (const point of frame.points) {
    const contact = group.get(point.id)

    if (contact) {
      if (contact.hasLifted) {
        return false
      }

      contact.last = point
    } else {
      group.set(point.id, {
        first: point,
        last: point,
        hasLifted: false,
      })
    }
  }

  return group.size <= count
}

/**
 * Measure staggered contact changes independently of motion duration.
 * @param timing - Validated count and optional windows.
 * @returns Per-session timing checks.
 */
function createGroupTimingWindow(timing: {
  pointers: number
  maxPressInterval: number
  maxReleaseInterval?: number
}) {
  const {
    maxPressInterval,
    maxReleaseInterval = ADVANCED_DEFAULTS.multiFingerTap.maxReleaseInterval,
  } = timing

  let firstRelease: number | undefined

  return {
    reset() {
      firstRelease = undefined
    },
    accepts(frame: GestureFrame, size: number) {
      if (frame.type === INPUT_TYPE.end) {
        firstRelease ??= frame.duration
      }

      return (
        (size === timing.pointers || frame.duration <= maxPressInterval)
        && (firstRelease === undefined
          || frame.duration - firstRelease <= maxReleaseInterval)
      )
    },
  }
}

/**
 * Reserve multi-contact movement for group drags, swipes and transforms.
 * @param hooks - Per-installation contact tracking.
 * @returns Group handlers with native motion restrictions.
 */
export function reserveGroupMotion<TRaw>(
  hooks: PluginHooks<TRaw>,
): PluginHooks<TRaw> {
  return {
    ...hooks,
    blockNative: BLOCK_MULTI_TOUCH,
  }
}
