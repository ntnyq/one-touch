import { INPUT_TYPE } from '@one-touch/core'
import { definePlugin, POINTER_COUNT } from '@one-touch/plugin'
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
import type { ContactSample } from '../../shared/contact.ts'
import { createContact } from '../../shared/contact.ts'
import { getDirection, getDominantAxis } from '../../shared/motion.ts'
import {
  createPanSampler,
  createPanPolicy,
  createPanTransition,
} from '../../shared/pan.ts'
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
  const { getShared, options: settings } = context
  const contact = createPanSampler(getShared(createContact<TRaw>), settings)
  const progress = createPanProgress(context, contact)
  const shouldResume = settings.resumeAfterMultiTouch
    ? createPanTransition()
    : undefined

  context.onReset(progress.reset)
  context.onReset(contact.reset)

  return {
    blockNative: {
      ...settings.blockNative,
      pinchZoom: settings.maxPointers > POINTER_COUNT.single,
    },
    onStart: progress.reset,
    onFrame(frame) {
      const transition = shouldResume?.(frame) === true
      const sample = contact.read(frame)
      const interrupted = !sample || sample.isInterrupted

      if (transition && 'resume' in contact && interrupted) {
        // A tracked primary may itself be the finger that just lifted.
        progress.finish(sample, true)
        progress.reset()
        contact.resume(frame)

        return
      }

      if (progress.isRejected()) {
        return
      }

      if (interrupted || frame.isLast) {
        progress.finish(sample, frame.points.length >= POINTER_COUNT.pair)
      } else if (frame.type === INPUT_TYPE.move) {
        progress.move(sample)
      }
    },
  }
}

/**
 * Resolve activation and deliver one drag segment at a time.
 * @param context - Pan callbacks and gesture competition controls.
 * @param contact - Shared activation and tap tolerance state.
 * @returns Operations for movement, interruption and a fresh motion baseline.
 */
function createPanProgress<TRaw>(
  context: PanContext<TRaw>,
  contact: Pick<ContactSample<TRaw>, 'flags'>,
) {
  const { fail, emit, options: settings } = context
  const events = GESTURE_EVENTS.pan
  const { flags } = contact
  const intent = createIntent<TRaw>(flags, settings)
  let isRejected = false

  function reset() {
    intent.reset()
    isRejected = false
    flags.isPanning = false
  }

  return {
    reset,
    isRejected: () => isRejected,
    finish(sample: ContactSample<TRaw> | undefined, waiting: boolean) {
      if (sample && flags.isPanning) {
        emit(
          sample.isInterrupted
            ? events[PHASE_INDEX.cancel]
            : events[PHASE_INDEX.end],
          intent.createPayload(sample.event),
        )
      } else if (!waiting || !settings.resumeAfterMultiTouch) {
        fail(
          !sample || sample.isInterrupted
            ? 'Contact interrupted'
            : 'Pan threshold not reached',
        )
      }
    },
    move({ event, offset }: ContactSample<TRaw>) {
      if (flags.isPanning) {
        emit(events[PHASE_INDEX.update], intent.createPayload(event))

        return
      }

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
