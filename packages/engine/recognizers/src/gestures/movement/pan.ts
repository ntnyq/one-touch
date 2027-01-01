import { INPUT_TYPE } from '@one-touch/core'
import { definePlugin } from '@one-touch/plugin'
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
} from '../../constants.ts'
import { createContact } from '../../shared/contact.ts'
import { getDirection, getDominantAxis } from '../../shared/motion.ts'
import { createPanSampler, createPanPolicy } from '../../shared/pan.ts'
import type { PanIntent } from '../../types.ts'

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

  return definePlugin({
    name: events[PHASE_INDEX.update],
    events,
    meta: {
      tags: ['recognizer', 'movement'],
    },
    defaults: GESTURE_DEFAULTS.pan,
    options,
    resolveOptions: createPanPolicy,
    setup: trackPan,
  })
}

/**
 * Manager services with validated axis and activation checks.
 */
type PanContext<TRaw> = PluginContext<
  'pan',
  (typeof GESTURE_EVENTS.pan)[number],
  TRaw,
  ReturnType<typeof createPanPolicy>
>

/**
 * Track the first axis decision separately from activation.
 * @param context - Per-instance pan settings and callbacks.
 * @returns Hooks for one drag session.
 */
function trackPan<TRaw>(context: PanContext<TRaw>): PluginHooks<TRaw> {
  const { getShared, fail, emit, options: settings } = context
  const events = GESTURE_EVENTS.pan
  const contact = createPanSampler(getShared(createContact<TRaw>), settings)
  const intent = createIntent<TRaw>(contact.flags, settings)
  let isRejected = false

  /**
   * Check movement intent before updating the pan.
   */
  function handlePanMove(event: MotionEvent<TRaw>, offset: number) {
    const { flags } = contact
    const intentState = intent.resolve(event, offset)

    if (intentState === PAN_INTENT.rejected) {
      isRejected = true
      fail('Pan axis mismatch')
    } else if (intentState === PAN_INTENT.accepted) {
      const payload = intent.createPayload(event)

      flags.isPanning = true
      emit(events[PHASE_INDEX.start], payload)
      emit(events[PHASE_INDEX.update], payload)
    }
  }

  context.onReset(() => intent.reset())
  context.onReset(contact.reset)

  return {
    onStart() {
      intent.reset()
      isRejected = false
    },
    onFrame(frame) {
      if (isRejected) {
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
        if (flags.isPanning) {
          emit(events[PHASE_INDEX.update], intent.createPayload(event))
        } else {
          handlePanMove(event, offset)
        }
      }
    },
  }
}

/**
 * Resolve the dominant axis before allowing the first emission.
 * @param flags - Shared tap tolerance.
 * @param policy - Validated movement and axis checks.
 * @returns A session-scoped intent resolver and payload builder.
 */
function createIntent<TRaw>(
  flags: { tapTolerance: number },
  policy: ReturnType<typeof createPanPolicy>,
) {
  const { isAxisLocked, axisThreshold } = policy

  let initialMovement: MotionEvent<TRaw>['movement'] | undefined

  return {
    reset() {
      initialMovement = undefined
    },
    resolve(event: MotionEvent<TRaw>, offset: number): PanIntent {
      const reached = policy.reached(
        event.movement,
        offset,
        isAxisLocked ? initialMovement : undefined,
      )

      if (
        !initialMovement
        && (axisThreshold ? offset >= axisThreshold : reached)
      ) {
        initialMovement = event.movement

        if (!policy.accepts(initialMovement)) {
          return PAN_INTENT.rejected
        }
      }

      return initialMovement
        && reached
        && policy.ready(event.duration, offset, flags.tapTolerance)
        ? PAN_INTENT.accepted
        : PAN_INTENT.pending
    },
    createPayload(event: MotionEvent<TRaw>) {
      const start = initialMovement ?? event.movement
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
