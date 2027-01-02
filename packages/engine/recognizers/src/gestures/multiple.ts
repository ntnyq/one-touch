import { INPUT_TYPE } from '@one-touch/core'
import type { GestureFrame } from '@one-touch/core'
import { getCenter } from '@one-touch/math'
import { definePlugin, POINTER_COUNT } from '@one-touch/plugin'
import type {
  GesturePlugin,
  AdvancedOptions,
  MotionEvent,
  PluginHooks,
  PluginContext,
} from '@one-touch/plugin'
import { ADVANCED_DEFAULTS, GESTURE_EVENTS, PHASE_INDEX } from '../constants.ts'
import {
  hasExceededGroupTolerance,
  reserveGroupMotion,
  resolveGroupOptions,
  trackGroup,
} from '../shared/group.ts'
import type { TrackedContact } from '../shared/group.ts'
import { assertDuration, assertHold, assertLimits } from '../shared/limits.ts'
import { computeMotion } from '../shared/motion.ts'
import { isOutsideTapDuration } from '../shared/tap.ts'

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
): GesturePlugin<
  'twoFingerTap',
  'twoFingerTap',
  typeof ADVANCED_DEFAULTS.twoFingerTap,
  ReturnType<typeof resolveTapOptions>
> {
  const events = GESTURE_EVENTS.twoFingerTap

  return definePlugin({
    name: events[0],
    events,
    meta: {
      tags: ['recognizer', 'multiple'],
    },
    defaults: ADVANCED_DEFAULTS.twoFingerTap,
    options,
    resolveOptions(settings) {
      return resolveTapOptions({
        ...settings,
        pointers: POINTER_COUNT.pair,
      })
    },
    setup(context) {
      const { options: settings, emit } = context

      return trackTap(settings, context, frame => emit(events[0], frame))
    },
  })
}

/**
 * Match a tap by an exact number of overlapping contacts.
 * @param options - Contact count, duration in milliseconds and movement tolerance.
 * @returns A reusable tap recognizer.
 * @example
 * ```typescript
 * import { createMultiFingerTap } from 'one-touch/recognizers'
 * const plugin = createMultiFingerTap({ pointers: 3 })
 * ```
 */
export function createMultiFingerTap(
  options: AdvancedOptions['multiFingerTap'] = {},
): GesturePlugin<
  'multiFingerTap',
  (typeof GESTURE_EVENTS.multiFingerTap)[number],
  typeof ADVANCED_DEFAULTS.multiFingerTap
> {
  const events = GESTURE_EVENTS.multiFingerTap

  return definePlugin({
    name: events[0],
    events,
    meta: {
      tags: ['recognizer', 'multiple'],
    },
    defaults: ADVANCED_DEFAULTS.multiFingerTap,
    resolveOptions: resolveTapOptions,
    options,
    setup(context) {
      const { options: settings, emit } = context

      return trackTap(settings, context, frame => emit(events[0], frame))
    },
  })
}

/**
 * Validate the release window and motion tolerance for both group taps.
 * @param settings - Group tap limits with a fixed contact count.
 * @returns Validated limits for one installation.
 */
function resolveTapOptions(
  settings: Required<NonNullable<AdvancedOptions['multiFingerTap']>>,
): Required<NonNullable<AdvancedOptions['multiFingerTap']>> {
  assertDuration(settings.minDuration, settings.maxDuration)
  assertLimits({
    tolerance: settings.tolerance,
  })

  return resolveGroupOptions(settings)
}

/**
 * Apply the same overlap and displacement policy to both tap names.
 * @param settings - Effective tap limits.
 * @param context - Shared hold state and competition services.
 * @param send - Deliver the final release.
 * @returns Hooks for one manager.
 */
function trackTap(
  settings: Required<NonNullable<AdvancedOptions['multiFingerTap']>>,
  context: Pick<
    PluginContext<'multiFingerTap', 'multiFingerTap', unknown>,
    'getShared' | 'onReset' | 'fail'
  >,
  send: (frame: GestureFrame) => void,
) {
  const state = context.getShared(createGroupState)
  const { minDuration, maxDuration, tolerance } = settings

  return trackGroup(settings, context, (frame, contacts) => {
    if (
      frame.isHandoff === true
      || (!frame.isFirst && state.hasLongPressed)
      || isOutsideTapDuration(frame, minDuration, maxDuration)
      || hasExceededGroupTolerance(contacts, tolerance)
    ) {
      return false
    }

    if (frame.isLast) {
      send(frame)
    }

    return true
  })
}

/**
 * Share hold recognition until the next session, including staggered lifts.
 * @returns State scoped to one manager.
 */
function createGroupState() {
  return {
    hasLongPressed: false,
  }
}

/**
 * Recognize one stationary hold after all required contacts overlap.
 * @param options - Contact count, delay in milliseconds and per-contact tolerance.
 * @returns A reusable multi-finger long press recognizer.
 * @example
 * ```typescript
 * import { createMultiFingerLongPress } from 'one-touch/recognizers'
 * const hold = createMultiFingerLongPress({ pointers: 3, delay: 600 })
 * ```
 */
export function createMultiFingerLongPress(
  options: AdvancedOptions['multiFingerLongPress'] = {},
): GesturePlugin<
  'multiFingerLongPress',
  (typeof GESTURE_EVENTS.multiFingerLongPress)[number],
  typeof ADVANCED_DEFAULTS.multiFingerLongPress
> {
  const events = GESTURE_EVENTS.multiFingerLongPress

  return definePlugin({
    name: events[0],
    events,
    meta: {
      tags: ['recognizer', 'multiple'],
    },
    defaults: ADVANCED_DEFAULTS.multiFingerLongPress,
    options,
    resolveOptions(settings) {
      assertHold(settings.delay, settings.tolerance)

      return resolveGroupOptions(settings)
    },
    setup: trackLongPress,
  })
}

/**
 * Resolved timing and contact limits for one multi-finger hold.
 */
type GroupHoldContext<TRaw> = PluginContext<
  'multiFingerLongPress',
  'multiFingerLongPress',
  TRaw,
  Required<NonNullable<AdvancedOptions['multiFingerLongPress']>>
>

/**
 * Start one timer per group and keep the latest eligible frame for delivery.
 * @param context - Manager services and resolved hold settings.
 * @returns Hooks that stop the timer on interruption or reset.
 */
function trackLongPress<TRaw>(
  context: GroupHoldContext<TRaw>,
): PluginHooks<TRaw> {
  const { options: settings, fail, emit } = context
  const { pointers, delay, tolerance } = settings
  const [event] = GESTURE_EVENTS.multiFingerLongPress
  const state = context.getShared(createGroupState)

  let latest: GestureFrame<TRaw> | undefined
  let stop: (() => void) | undefined

  /**
   * Cancel the pending timer and discard the last group frame.
   */
  function clearLongPress() {
    stop?.()
    stop = undefined
    latest = undefined
  }

  context.onDispose(clearLongPress)

  return trackGroup<TRaw>(
    settings,
    {
      onReset: context.onReset,
      fail(reason) {
        clearLongPress()

        if (!state.hasLongPressed) {
          fail(reason)
        }
      },
    },
    (frame, contacts) => {
      if (state.hasLongPressed) {
        return true
      }

      if (
        frame.isHandoff === true
        || frame.type === INPUT_TYPE.end
        || hasExceededGroupTolerance(contacts, tolerance)
      ) {
        return false
      }

      if (frame.points.length === pointers) {
        if (!latest && context.isEventNeeded(event)) {
          stop = context.schedule(delay, () => {
            if (latest) {
              state.hasLongPressed = true
              emit(event, latest)
            }
          })
        }

        latest = frame
      }

      return true
    },
    () => {
      clearLongPress()
      state.hasLongPressed = false
    },
  )
}

/**
 * Track centroid motion from the moment all required contacts overlap.
 * @param options - Exact contact count and minimum displacement in input units.
 * @returns A reusable pan recognizer.
 * @example
 * ```typescript
 * import { createMultiFingerPan } from 'one-touch/recognizers'
 * const plugin = createMultiFingerPan({ pointers: 3, threshold: 4 })
 * ```
 */
export function createMultiFingerPan(
  options: AdvancedOptions['multiFingerPan'] = {},
): GesturePlugin<
  'multiFingerPan',
  (typeof GESTURE_EVENTS.multiFingerPan)[number],
  typeof ADVANCED_DEFAULTS.multiFingerPan
> {
  const events = GESTURE_EVENTS.multiFingerPan

  return definePlugin({
    name: events[PHASE_INDEX.update],
    events,
    meta: {
      tags: ['recognizer', 'multiple'],
    },
    defaults: ADVANCED_DEFAULTS.multiFingerPan,
    options,
    resolveOptions(settings) {
      assertLimits({
        threshold: settings.threshold,
      })

      return resolveGroupOptions(settings)
    },
    setup(context) {
      return reserveGroupMotion(trackPan(context))
    },
  })
}

/**
 * Establish the origin only after all contacts arrive and stop on the first lift.
 * @param context - Settings and lifecycle callbacks for this installation.
 * @returns Hooks for a fixed group of contacts.
 */
function trackPan<TRaw>({
  options: settings,
  emit,
  fail,
  onReset,
}: PluginContext<
  'multiFingerPan',
  (typeof GESTURE_EVENTS.multiFingerPan)[number],
  TRaw,
  Required<NonNullable<AdvancedOptions['multiFingerPan']>>
>): PluginHooks<TRaw> {
  const events = GESTURE_EVENTS.multiFingerPan
  const { pointers, threshold } = settings

  let measure: ReturnType<typeof createPanMotion<TRaw>> | undefined
  let isActive = false

  /**
   * Discard motion history and clear the activation flag.
   */
  function resetGroupPan() {
    measure = undefined
    isActive = false
  }

  /**
   * End or cancel the group pan and clear its tracking state.
   * @param center - Final contact center, omitted for cancellation.
   */
  function endPan(frame: GestureFrame<TRaw>, center?: GestureFrame['center']) {
    const event = isActive ? measure?.(frame, center) : undefined

    resetGroupPan()

    if (event) {
      emit(events[center ? PHASE_INDEX.end : PHASE_INDEX.cancel], event)
    } else {
      fail('Contact group interrupted before pan activation')
    }
  }

  return trackGroup<TRaw>(
    settings,
    {
      onReset,
      fail: (_, frame) => endPan(frame),
    },
    (frame, contacts, stop) => {
      if (frame.type === INPUT_TYPE.end && measure) {
        // Later contacts must not invalidate a pan queued by an exclusive rule.
        stop()

        // Include lifted positions in the final centroid even for staggered releases.
        endPan(frame, getCenter(contacts.map(contact => contact.last)))
      } else if (frame.points.length === pointers) {
        if (!measure) {
          measure = createPanMotion(frame)
        } else if (frame.type === INPUT_TYPE.move) {
          const event = measure(frame, frame.center)
          const { x, y } = event.movement

          if (!isActive && Math.hypot(x, y) >= threshold) {
            isActive = true
            emit(events[PHASE_INDEX.start], event)
          }

          if (isActive) {
            emit(events[PHASE_INDEX.update], event)
          }
        }
      }

      return true
    },
    resetGroupPan,
  )
}

/**
 * Measure velocity over the time the full group has been present.
 * @param origin - First frame with the required number of contacts.
 * @returns A sampler that retains the last valid centroid on interruption.
 */
function createPanMotion<TRaw>(origin: GestureFrame<TRaw>) {
  let previous = computeMotion(origin.center, undefined, origin)

  return (frame: GestureFrame<TRaw>, center = previous.center) => {
    previous = computeMotion(origin.center, previous, {
      ...frame,
      center,
      duration: frame.timeStamp - origin.timeStamp,
    })

    // Preserve the active frame while reporting motion of the original group.
    return {
      ...previous,
      center: frame.center,
      duration: frame.duration,
    }
  }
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
): GesturePlugin<
  'multiFingerSwipe',
  (typeof GESTURE_EVENTS.multiFingerSwipe)[number],
  typeof ADVANCED_DEFAULTS.multiFingerSwipe
> {
  const events = GESTURE_EVENTS.multiFingerSwipe

  return definePlugin({
    name: events[0],
    events,
    meta: {
      tags: ['recognizer', 'multiple'],
    },
    defaults: ADVANCED_DEFAULTS.multiFingerSwipe,
    resolveOptions: resolveGroupSwipeOptions,
    options,
    setup(context) {
      const { options: settings, emit } = context
      const { maxDuration, distance: minimum, velocity } = settings
      let previous: MotionEvent | undefined

      const hooks = trackGroup(settings, context, (frame, contacts) => {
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

      return reserveGroupMotion(hooks)
    },
  })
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
function resolveGroupSwipeOptions(
  settings: Required<NonNullable<AdvancedOptions['multiFingerSwipe']>>,
) {
  const { maxDuration, distance: minimum, velocity } = settings

  assertLimits({
    maxDuration,
    distance: minimum,
    velocity,
  })

  return resolveGroupOptions(settings)
}
