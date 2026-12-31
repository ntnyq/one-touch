import { INPUT_TYPE } from '@one-touch/core'
import { AXIS, defineRecognizer } from '@one-touch/plugin'
import type {
  BuiltinOptions,
  MotionEvent,
  PluginContext,
  PluginHooks,
} from '@one-touch/plugin'
import {
  GESTURE_DEFAULTS,
  GESTURE_EVENTS,
  PAN_INTENT,
  PHASE_INDEX,
} from '../constants.ts'
import { createContact } from '../shared/contact.ts'
import { assertLimits } from '../shared/limits.ts'
import { getDirection, getDominantAxis } from '../shared/motion.ts'
import type { PanIntent } from '../types.ts'

/**
 * Track dragging until release or interruption.
 * @param options - Activation distance, axis selection and locking.
 * @returns A pan plugin.
 * @example
 * ```typescript
 * import { createPan } from 'one-touch/recognizers'
 * const drag = createPan({ threshold: 4, axis: 'x', shouldLockAxis: true })
 * ```
 */
export function createPan(options: BuiltinOptions['pan'] = {}) {
  const events = GESTURE_EVENTS.pan

  return defineRecognizer({
    name: events[PHASE_INDEX.update],
    events,
    options,
    setup: trackPan,
  })
}

/**
 * Track the first axis decision separately from activation.
 * @param context - Per-instance pan settings and callbacks.
 * @returns Hooks for one drag session.
 */
function trackPan<TRaw>(
  context: PluginContext<'pan', (typeof GESTURE_EVENTS.pan)[number], TRaw>,
): PluginHooks<TRaw> {
  const { getShared, fail, emit, options: settings } = context
  const events = GESTURE_EVENTS.pan
  const contact = getShared(createContact<TRaw>)
  const intent = createIntent<TRaw>(settings)
  let isRejected = false

  function move(event: MotionEvent<TRaw>, offset: number) {
    const { flags } = contact
    const intentState = intent.resolve(event, offset, flags.isPanning)

    if (intentState === PAN_INTENT.rejected) {
      isRejected = true
      fail('Pan axis mismatch')
    } else if (intentState === PAN_INTENT.accepted) {
      const payload = intent.createPayload(event)

      if (!flags.isPanning) {
        flags.isPanning = true
        emit(events[PHASE_INDEX.start], payload)
      }

      emit(events[PHASE_INDEX.update], payload)
    }
  }

  return {
    reset() {
      intent.reset()
      contact.reset()
    },
    onFrame(frame) {
      if (frame.isFirst) {
        intent.reset()
        isRejected = false
      } else if (isRejected) {
        return
      }

      const sample = contact.read(frame)

      if (!sample) {
        fail('Contact interrupted')

        return
      }

      const { event, flags, isInterrupted, offset } = sample

      if (isInterrupted || frame.isLast) {
        if (flags.isPanning) {
          emit(
            isInterrupted
              ? events[PHASE_INDEX.cancel]
              : events[PHASE_INDEX.end],
            intent.createPayload(event),
          )
        } else {
          fail(
            isInterrupted ? 'Contact interrupted' : 'Pan threshold not reached',
          )
        }
      } else if (frame.type === INPUT_TYPE.move) {
        move(event, offset)
      }
    },
  }
}

/**
 * Resolve the dominant axis before allowing the first emission.
 * @param settings - Optional pan thresholds and axis policy.
 * @returns A session-scoped intent resolver and payload builder.
 */
function createIntent<TRaw>(settings: BuiltinOptions['pan'] = {}) {
  const {
    threshold = GESTURE_DEFAULTS.pan.threshold,
    axis = GESTURE_DEFAULTS.pan.axis,
    axisThreshold = GESTURE_DEFAULTS.pan.axisThreshold,
    shouldLockAxis = GESTURE_DEFAULTS.pan.shouldLockAxis,
  } = settings

  assertLimits({
    threshold,
    axisThreshold,
  })

  if (
    !Object.values(AXIS).includes(axis)
    || typeof shouldLockAxis !== 'boolean'
  ) {
    throw new RangeError('Invalid pan axis or lock setting')
  }

  let initialMovement: MotionEvent<TRaw>['movement'] | undefined

  return {
    reset() {
      initialMovement = undefined
    },
    resolve(
      event: MotionEvent<TRaw>,
      offset: number,
      isActive: boolean,
    ): PanIntent {
      if (!initialMovement && offset >= (axisThreshold || threshold)) {
        initialMovement = event.movement

        if (axis !== AXIS.auto && getDominantAxis(initialMovement) !== axis) {
          return PAN_INTENT.rejected
        }
      }

      return initialMovement && (isActive || offset >= threshold)
        ? PAN_INTENT.accepted
        : PAN_INTENT.pending
    },
    createPayload(event: MotionEvent<TRaw>) {
      const start = initialMovement ?? event.movement
      const isAxisLocked = shouldLockAxis || axis !== AXIS.auto
      const currentAxis = getDominantAxis(isAxisLocked ? start : event.movement)

      return {
        ...event,
        axis: currentAxis,
        initialDirection: getDirection(start),
        direction: isAxisLocked
          ? getDirection(event.delta, currentAxis)
          : event.direction,
        isIntentional: true as const,
      }
    },
  }
}
