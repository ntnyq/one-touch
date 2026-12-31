import { INPUT_TYPE } from '@one-touch/core'
import type { GestureFrame, TouchPoint } from '@one-touch/core'
import { getCenter, getDistance } from '@one-touch/math'
import { defineRecognizer } from '@one-touch/plugin'
import type {
  AdvancedOptions,
  MotionEvent,
  PluginHooks,
} from '@one-touch/plugin'
import { ADVANCED_DEFAULTS, GESTURE_EVENTS } from '../constants.ts'
import { assertLimits } from '../shared/limits.ts'
import { computeMotion } from '../shared/motion.ts'

/**
 * Match two contacts that overlap and stay close to their origins.
 * @param options - Recognition limits in input units and milliseconds.
 * @returns A reusable recognizer.
 * @example
 * ```typescript
 * import { createTwoFingerTap } from 'one-touch/recognizers'
 * const plugin = createTwoFingerTap({ tolerance: 6 })
 * ```
 */
export function createTwoFingerTap(
  options: AdvancedOptions['twoFingerTap'] = {},
) {
  const events = GESTURE_EVENTS.twoFingerTap

  return defineRecognizer({
    name: events[0],
    events,
    options,
    setup({ options: settings, emit, fail }) {
      const defaults = ADVANCED_DEFAULTS.twoFingerTap

      const {
        maxDuration = defaults.maxDuration,
        tolerance = defaults.tolerance,
      } = settings ?? {}

      assertLimits({
        maxDuration,
        tolerance,
      })

      return trackGroup(2, fail, (frame, contacts) => {
        if (
          frame.isHandoff === true
          || frame.duration > maxDuration
          || contacts.some(
            ({ first, last }) => getDistance(first, last) > tolerance,
          )
        ) {
          return false
        }

        if (frame.isLast) {
          emit(events[0], frame)
        }

        return true
      })
    },
  })
}

/**
 * Require each contact to travel in the direction of the group.
 * @param options - Recognition limits in input units and milliseconds.
 * @returns A reusable recognizer.
 * @example
 * ```typescript
 * import { createMultiFingerSwipe } from 'one-touch/recognizers'
 * const plugin = createMultiFingerSwipe({ pointers: 3 })
 * ```
 */
export function createMultiFingerSwipe(
  options: AdvancedOptions['multiFingerSwipe'] = {},
) {
  const events = GESTURE_EVENTS.multiFingerSwipe

  return defineRecognizer({
    name: events[0],
    events,
    options,
    setup({ options: settings, emit, fail }) {
      const { maxDuration, pointers, minimum, velocity } =
        resolveSwipe(settings)
      let previous: MotionEvent | undefined

      return trackGroup(pointers, fail, (frame, contacts) => {
        if (frame.duration > maxDuration) {
          return false
        }

        const event = computeGroupMotion(
          frame,
          contacts,
          frame.isFirst ? undefined : previous,
        )

        previous = frame.isLast ? undefined : event

        if (!event) {
          return false
        }

        if (!frame.isLast) {
          return true
        }

        if (!frame.duration) {
          return false
        }

        const { x, y } = event.movement
        const distance = Math.hypot(x, y)
        // Project each displacement onto the mean direction to reject opposing fingers.
        const limit = Math.max(minimum, velocity * frame.duration)

        if (
          !distance
          || contacts.some(
            ({ first, last }) =>
              ((last.x - first.x) * x + (last.y - first.y) * y) / distance
              < limit,
          )
        ) {
          return false
        }

        emit(events[0], event)

        return true
      })
    },
  })
}

/**
 * Retain lifted positions for the final group centroid.
 */
interface TrackedContact {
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
 * Require simultaneous participation before the first release.
 * @param count - Exact number of contacts.
 * @param fail - Report rejection to composition rules.
 * @param accept - Check movement and emit on a valid final release.
 * @returns Hooks isolated to one manager.
 */
function trackGroup(
  count: number,
  fail: (reason: string) => void,
  accept: (frame: GestureFrame, contacts: TrackedContact[]) => boolean,
): PluginHooks<unknown> {
  const group = new Map<number, TrackedContact>()
  let isRejected = false

  function reset() {
    group.clear()
    isRejected = false
  }

  return {
    reset,
    onFrame(frame) {
      if (frame.isFirst) {
        reset()
      }

      if (isRejected) {
        return
      }

      if (
        frame.type === INPUT_TYPE.cancel
        || !update(group, frame, count)
        || !accept(frame, [...group.values()])
      ) {
        isRejected = true
        fail('Invalid contact group or motion')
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
function update(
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
 * Include lifted contacts to keep the centroid stable during staggered releases.
 * @param frame - Current group snapshot.
 * @param contacts - Initial and latest positions.
 * @param previous - Prior centroid measurement.
 * @returns Group motion, rebased as new contacts join.
 */
function computeGroupMotion(
  frame: GestureFrame,
  contacts: TrackedContact[],
  previous?: MotionEvent,
) {
  const origin = getCenter(contacts.map(contact => contact.first))
  const end = getCenter(contacts.map(contact => contact.last))

  if (!origin || !end) {
    return undefined
  }

  // A newly added finger changes the centroid without translating the group.
  const baseline = frame.type === INPUT_TYPE.start ? undefined : previous

  return computeMotion(origin, baseline, {
    ...frame,
    center: end,
  })
}

/**
 * Capture validated multiFingerSwipe options for this installation.
 * @param settings - Effective manager overrides.
 * @returns Resolved limits and tracking policy.
 */
function resolveSwipe(
  settings: AdvancedOptions['multiFingerSwipe'] | undefined,
) {
  const defaults = ADVANCED_DEFAULTS.multiFingerSwipe

  const {
    maxDuration = defaults.maxDuration,
    pointers = defaults.pointers,
    distance: minimum = defaults.distance,
    velocity = defaults.velocity,
  } = settings ?? {}

  assertLimits({
    maxDuration,
    distance: minimum,
    velocity,
  })

  if (!Number.isSafeInteger(pointers) || pointers < 2) {
    throw new RangeError('Expected at least two contacts')
  }

  return {
    maxDuration,
    pointers,
    minimum,
    velocity,
  }
}
