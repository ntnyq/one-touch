import { AXIS, VELOCITY_MODE, DIRECTION, definePlugin } from '@one-touch/plugin'
import type {
  BuiltinOptions,
  MotionEvent,
  PluginContext,
  PluginHooks,
} from '@one-touch/plugin'
import { GESTURE_DEFAULTS, GESTURE_EVENTS } from '../../constants.ts'
import { createContact } from '../../shared/contact.ts'
import { assertDuration, assertLimits } from '../../shared/limits.ts'
import { getDirection, getDominantAxis } from '../../shared/motion.ts'
import { getPanRestrictions } from '../../shared/pan.ts'

/**
 * A diagonal is the largest possible deviation in degrees from the dominant axis.
 */
const MAX_AXIS_ANGLE_DEG = 45

/**
 * Check displacement and average speed on release.
 * @param options - Distance, speed in units per millisecond and duration limits.
 * @returns A swipe plugin.
 * @example
 * ```typescript
 * import { createSwipe } from 'one-touch/recognizers'
 * const flick = createSwipe({ distance: 40 })
 * ```
 */
export function createSwipe(options: BuiltinOptions['swipe'] = {}) {
  const events = GESTURE_EVENTS.swipe

  return definePlugin({
    name: events[0],
    events,
    meta: {
      tags: ['recognizer', 'movement'],
    },
    defaults: GESTURE_DEFAULTS.swipe,
    resolveOptions: resolveSwipeOptions,
    options,
    setup<TRaw>({
      getShared,
      onReset,
      fail,
      emit,
      options: limits,
    }: PluginContext<
      'swipe',
      (typeof events)[number],
      TRaw,
      ReturnType<typeof resolveSwipeOptions>
    >): PluginHooks<TRaw> {
      const contact = getShared(createContact<TRaw>)

      onReset(contact.reset)

      return {
        blockNative: limits.blockNative,
        onFrame(frame) {
          const sample = contact.read(frame)

          if (
            !sample
            || sample.isInterrupted
            || frame.duration > limits.maxDuration
          ) {
            fail(
              !sample || sample.isInterrupted
                ? 'Contact interrupted'
                : 'Swipe duration exceeded limit',
            )

            return
          }

          if (!frame.isLast) {
            return
          }

          const reason = limits.failure(sample.event)

          if (!reason) {
            emit(events[0], sample.event)
          } else {
            fail(reason)
          }
        },
      }
    },
  })
}

/**
 * Resolve and validate limits before accepting a session.
 * @param settings - Effective single-contact swipe settings.
 * @returns Release failure check and timeout.
 */
function resolveSwipeOptions(
  settings: Required<Omit<BuiltinOptions['swipe'], 'direction'>>
    & Pick<BuiltinOptions['swipe'], 'direction'>,
) {
  const {
    axis,
    direction,
    velocityMode,
    maxAngle,
    minDuration,
    distance,
    velocity: minSpeed,
    maxDuration,
  } = settings

  assertLimits({
    maxAngle,
    distance,
    velocity: minSpeed,
  })

  const directionFailure = createDirectionFilter(axis, direction, maxAngle)

  if (!Object.values(VELOCITY_MODE).includes(velocityMode)) {
    throw new RangeError('Invalid swipe velocity mode')
  }

  assertDuration(minDuration, maxDuration)

  let swipeAxis = axis

  if (axis === AXIS.auto && direction) {
    swipeAxis =
      direction === DIRECTION.left || direction === DIRECTION.right
        ? AXIS.x
        : AXIS.y
  }

  return {
    blockNative: getPanRestrictions(swipeAxis),
    maxDuration,
    failure({ movement, velocity, releaseVelocity, duration }: MotionEvent) {
      const speed =
        velocityMode === VELOCITY_MODE.release ? releaseVelocity : velocity

      if (duration <= 0 || duration < minDuration) {
        return 'Swipe duration too short'
      }

      if (Math.hypot(movement.x, movement.y) < distance) {
        return 'Swipe distance below threshold'
      }

      if (Math.hypot(speed.x, speed.y) < minSpeed) {
        return 'Swipe speed below threshold'
      }

      return directionFailure(movement)
    },
  }
}

/**
 * Check the total displacement, independent of the last sample direction.
 * @param axis - Allowed dominant axis.
 * @param direction - Optional signed direction.
 * @param maxAngle - Maximum deviation from the dominant axis in degrees.
 * @returns A failure check using the same tie breaking as pan.
 */
function createDirectionFilter(
  axis: NonNullable<BuiltinOptions['swipe']['axis']>,
  direction: BuiltinOptions['swipe']['direction'],
  maxAngle: number,
) {
  if (
    !Object.values(AXIS).includes(axis)
    || (direction !== undefined
      && ![
        DIRECTION.left,
        DIRECTION.right,
        DIRECTION.up,
        DIRECTION.down,
      ].includes(direction))
    || maxAngle > MAX_AXIS_ANGLE_DEG
  ) {
    throw new RangeError('Invalid swipe axis, direction, or angle')
  }

  const radians = (maxAngle * Math.PI) / 180

  return (movement: MotionEvent['movement']) => {
    const dominant = getDominantAxis(movement)
    const cross = dominant === AXIS.x ? AXIS.y : AXIS.x

    if (axis !== AXIS.auto && dominant !== axis) {
      return 'Swipe axis mismatch'
    }

    if (direction !== undefined && getDirection(movement) !== direction) {
      return 'Swipe direction mismatch'
    }

    if (
      maxAngle !== MAX_AXIS_ANGLE_DEG
      && Math.atan2(Math.abs(movement[cross]), Math.abs(movement[dominant]))
        > radians
    ) {
      return 'Swipe angle exceeded limit'
    }

    return undefined
  }
}
