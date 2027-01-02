import { INPUT_TYPE } from '@one-touch/core'
import type { GestureFrame } from '@one-touch/core'
import { getCenter, TURN_DEGREES } from '@one-touch/math'
import { definePlugin } from '@one-touch/plugin'
import type {
  AdvancedOptions,
  PluginContext,
  PluginHooks,
  TransformEvent,
} from '@one-touch/plugin'
import {
  ADVANCED_DEFAULTS,
  GESTURE_EVENTS,
  PHASE_INDEX,
} from '../../constants.ts'
import { measureTransform } from '../../shared/geometry.ts'
import type { TrackedContact } from '../../shared/group.ts'
import {
  reserveGroupMotion,
  resolveGroupOptions,
  trackGroup,
} from '../../shared/group.ts'

/**
 * Minimum contact spread in input units for stable rotation and scale after overlap.
 */
const MIN_SPREAD = 1e-6

/**
 * Squared spread threshold for comparison with the reference energy.
 */
const MIN_SPREAD_SQUARED = MIN_SPREAD ** 2

/**
 * Fit one translation, rotation and uniform scale to all participating contacts.
 * @param options - Exact count and maximum arrival interval in milliseconds.
 * @returns A recognizer ending at the first lift.
 * @example
 * ```typescript
 * import { createMultiFingerTransform } from 'one-touch/recognizers'
 * const transform = createMultiFingerTransform({ pointers: 4 })
 * ```
 */
export function createMultiFingerTransform(
  options: AdvancedOptions['multiFingerTransform'] = {},
) {
  const events = GESTURE_EVENTS.multiFingerTransform

  return definePlugin({
    name: events[PHASE_INDEX.update],
    events,
    meta: {
      tags: ['recognizer', 'transform'],
    },
    defaults: ADVANCED_DEFAULTS.multiFingerTransform,
    options,
    resolveOptions: resolveGroupOptions,
    setup(context) {
      return reserveGroupMotion(trackTransform(context))
    },
  })
}

/**
 * Track a fixed membership in arrival order, including the final lifted positions.
 * @param context - Settings and delivery for one manager.
 * @returns Group lifecycle hooks.
 */
function trackTransform<TRaw>(
  context: PluginContext<
    'multiFingerTransform',
    (typeof GESTURE_EVENTS.multiFingerTransform)[number],
    TRaw,
    Required<NonNullable<AdvancedOptions['multiFingerTransform']>>
  >,
): PluginHooks<TRaw> {
  const { options, emit, fail, onReset } = context
  const events = GESTURE_EVENTS.multiFingerTransform
  let previous: TransformEvent<TRaw> | undefined
  let start = 0

  return trackGroup<TRaw>(
    options,
    {
      onReset,
      fail(reason, frame) {
        if (previous) {
          emit(
            events[PHASE_INDEX.cancel],
            measureTransform(
              frame,
              previous,
              frame.timeStamp - start,
              fitGroup,
            ),
          )
        } else {
          fail(reason)
        }
      },
    },
    (frame, contacts, stop) => {
      if (contacts.length < options.pointers) {
        return true
      }

      if (!previous) {
        start = frame.timeStamp
        previous = measureTransform(frame)
        emit(events[PHASE_INDEX.start], previous)
      } else {
        previous = measureGroup(frame, contacts, previous, start)

        if (frame.type === INPUT_TYPE.end) {
          stop()
          emit(events[PHASE_INDEX.end], {
            ...previous,
            ...frame,
          })
        } else {
          emit(events[PHASE_INDEX.update], previous)
        }
      }

      return true
    },
    () => {
      previous = undefined
    },
  )
}

/**
 * Least-squares similarity fit using centered dot and cross products.
 * @param previous - Last complete group in arrival order.
 * @param points - Matching current coordinates.
 * @returns Neutral change when coincident contacts leave the angle undefined.
 */
function fitGroup(previous: GestureFrame, points: GestureFrame['points']) {
  const center = getCenter(points) ?? previous.center
  let dot = 0
  let cross = 0
  let energy = 0

  for (const [i, point] of points.entries()) {
    const before = previous.points[i]

    if (!before) {
      continue
    }

    const x = before.x - previous.center.x
    const y = before.y - previous.center.y
    const u = point.x - center.x
    const v = point.y - center.y

    dot += x * u + y * v
    cross += x * v - y * u
    energy += x * x + y * y
  }

  const magnitude = Math.hypot(dot, cross)

  if (
    energy < MIN_SPREAD_SQUARED
    || magnitude < MIN_SPREAD * Math.sqrt(energy)
  ) {
    return {
      deltaScale: 1,
      deltaRotation: 0,
    }
  }

  return {
    deltaScale: magnitude / energy,
    deltaRotation: (Math.atan2(cross, dot) * TURN_DEGREES.half) / Math.PI,
  }
}

/**
 * Restore lifted positions while measuring the group's last displacement.
 * @param frame - Active contacts from the manager.
 * @param contacts - Full group in arrival order.
 * @param previous - Last accumulated transform.
 * @param start - Timestamp of full overlap.
 * @returns Transform relative to the initial group.
 */
function measureGroup<TRaw>(
  frame: GestureFrame<TRaw>,
  contacts: TrackedContact[],
  previous: TransformEvent<TRaw>,
  start: number,
) {
  const points = contacts.map(contact => contact.last)
  const sample = {
    ...frame,
    points,
    center: getCenter(points) ?? frame.center,
  }

  return measureTransform(sample, previous, frame.timeStamp - start, fitGroup)
}
