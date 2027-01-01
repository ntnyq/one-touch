import { INPUT_TYPE } from '@one-touch/core'
import type { GestureFrame, Point } from '@one-touch/core'
import type { BuiltinOptions, MotionEvent } from '@one-touch/plugin'
import { AXIS } from '@one-touch/plugin'
import { GESTURE_DEFAULTS } from '../constants.ts'
import type { createContact } from './contact.ts'
import { assertDelay, assertLimits } from './limits.ts'
import { computeMotion, getDominantAxis } from './motion.ts'

/**
 * A diagonal is the largest possible deviation in degrees from the dominant axis.
 */
const MAX_AXIS_ANGLE_DEG = 45

/**
 * Track the original finger independently of centroid changes. Reuse the cached
 * single-contact sample unless custom motion tracking is requested.
 * @param contact - Shared tap, pan and press suppression state.
 * @param settings - Per-manager drag policy.
 * @returns A sampler scoped to this pan installation.
 */
export function createPanSampler<TRaw>(
  contact: ReturnType<typeof createContact<TRaw>>,
  settings: Pick<
    Required<BuiltinOptions['pan']>,
    'maxPointers' | 'velocityWindow'
  >,
) {
  const { maxPointers, velocityWindow } = settings

  if (
    maxPointers === 1
    && velocityWindow === GESTURE_DEFAULTS.pan.velocityWindow
  ) {
    return contact
  }

  return trackPrimary(contact, maxPointers, velocityWindow)
}

/**
 * Keep the first contact as the motion origin through secondary presses.
 * @param contact - Shared flags for tap suppression.
 * @param maxPointers - Maximum contact count.
 * @param velocityWindow - Smoothing time in milliseconds.
 * @returns Motion snapshots for the original pointer.
 */
function trackPrimary<TRaw>(
  contact: ReturnType<typeof createContact<TRaw>>,
  maxPointers: number,
  velocityWindow: number,
) {
  let first: GestureFrame<TRaw>['points'][number] | undefined
  let last: MotionEvent<TRaw> | undefined

  function reset() {
    first = undefined
    last = undefined
    contact.reset()
  }

  return {
    reset,
    flags: contact.flags,
    read(frame: GestureFrame<TRaw>) {
      if (frame.isFirst) {
        last = undefined
        first = frame.points[0]
        contact.read(frame)
      }

      if (!first) {
        return undefined
      }

      const { center, interrupted } = getPrimaryPosition(frame, first, last)
      const event = computeMotion(
        first,
        last,
        {
          ...frame,
          center: {
            x: center.x,
            y: center.y,
          },
        },
        velocityWindow,
      )
      const isInterrupted =
        frame.type === INPUT_TYPE.cancel
        || frame.points.length > maxPointers
        || interrupted

      last = event

      if (frame.isLast || isInterrupted) {
        first = undefined
        last = undefined
      }

      return {
        event,
        flags: contact.flags,
        isInterrupted,
        offset: Math.hypot(event.movement.x, event.movement.y),
      }
    },
  }
}

/**
 * Capture the distance policy so mutations cannot change active sessions.
 * @param threshold - Radial distance or horizontal and vertical component thresholds.
 * @returns Whether travel on the selected axis is sufficient.
 */
export function createDistanceCheck(
  threshold: NonNullable<BuiltinOptions['pan']['threshold']>,
) {
  if (typeof threshold === 'number') {
    assertLimits({
      threshold,
    })

    return (_movement: Point, offset: number) => offset >= threshold
  }

  if (!Array.isArray(threshold) || !hasPairLength(threshold)) {
    throw new RangeError('Expected two pan thresholds')
  }

  const x: number = threshold[0]
  const y: number = threshold[1]

  assertLimits({
    x,
    y,
  })

  return (movement: Point, _offset: number, initial: Point = movement) =>
    getDominantAxis(initial) === AXIS.x
      ? Math.abs(movement.x) >= x
      : Math.abs(movement.y) >= y
}

/**
 * Resolve the activation delay, movement thresholds and initial angle.
 * @param settings - Pan activation policy.
 * @returns Independent axis and activation checks.
 */
export function createPanPolicy(settings: Required<BuiltinOptions['pan']>) {
  const {
    threshold,
    axisAngle,
    filterTaps,
    activationDelay,
    maxPointers,
    velocityWindow,
  } = settings

  assertDelay(velocityWindow)

  if (!Number.isSafeInteger(maxPointers) || maxPointers < 1) {
    throw new RangeError('Expected a positive pan pointer limit')
  }

  const { axis, axisThreshold, shouldLockAxis } = resolveAxis(settings)

  assertDelay(activationDelay)
  assertLimits({
    axisThreshold,
    axisAngle,
  })

  if (axisAngle > MAX_AXIS_ANGLE_DEG || typeof filterTaps !== 'boolean') {
    throw new RangeError('Invalid pan angle or tap filter')
  }

  const reached = createDistanceCheck(threshold)
  const radians = (axisAngle * Math.PI) / 180

  return {
    maxPointers,
    velocityWindow,
    isAxisLocked: shouldLockAxis || axis !== AXIS.auto,
    axisThreshold,
    reached,
    accepts(movement: Point) {
      if (axis !== AXIS.auto && getDominantAxis(movement) !== axis) {
        return false
      }

      const { x, y } = movement
      const a = Math.abs(x)
      const b = Math.abs(y)

      return (
        axisAngle === MAX_AXIS_ANGLE_DEG
        || Math.atan2(Math.min(a, b), Math.max(a, b)) <= radians
      )
    },
    ready(duration: number, offset: number, tolerance: number) {
      return duration >= activationDelay && (!filterTaps || offset > tolerance)
    },
  }
}

/**
 * Include the last released sample, falling back to the last tracked position.
 * @param frame - Current contact snapshot.
 * @param first - Original pointer.
 * @param last - Previous motion sample.
 * @returns Primary coordinates and whether another pointer replaced it.
 */
function getPrimaryPosition(
  frame: GestureFrame,
  first: GestureFrame['points'][number],
  last: MotionEvent | undefined,
) {
  const current = frame.points.find(point => point.id === first.id)
  const lifted = frame.changedPoints.find(point => point.id === first.id)

  return {
    center: current ?? lifted ?? last?.center ?? first,
    interrupted:
      !current
      && (!frame.isLast || (frame.changedPoints.length > 0 && !lifted)),
  }
}

/**
 * Check tuple arity at the untyped JavaScript boundary.
 * @param values - Supplied axis distances.
 * @returns Whether both axes are present without extra entries.
 */
function hasPairLength(values: readonly unknown[]) {
  return values.length === 2
}

/**
 * Resolve the initial axis selection independently of motion thresholds.
 * @param settings - Per-manager pan settings.
 * @returns Validated axis and lock policy.
 */
function resolveAxis(settings: Required<BuiltinOptions['pan']>) {
  const { axis, axisThreshold, shouldLockAxis } = settings

  if (
    !Object.values(AXIS).includes(axis)
    || typeof shouldLockAxis !== 'boolean'
  ) {
    throw new RangeError('Invalid pan axis or lock setting')
  }

  return {
    axis,
    axisThreshold,
    shouldLockAxis,
  }
}
