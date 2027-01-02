import type { GestureFrame } from '@one-touch/core'
import { definePlugin } from '@one-touch/plugin'
import type {
  BuiltinOptions,
  GestureOptionsMap,
  PluginContext,
  PluginHooks,
} from '@one-touch/plugin'
import { GESTURE_DEFAULTS, GESTURE_EVENTS } from '../../constants.ts'
import { createContact } from '../../shared/contact.ts'
import {
  assertDuration,
  assertLimits,
  assertDelay,
} from '../../shared/limits.ts'
import { isMatchingTap, isOutsideTapDuration } from '../../shared/tap.ts'

/**
 * Accept only own matching fields, including when called from JavaScript.
 * @param limits - Factory or manager matching settings.
 * @returns Supplied limits without inherited fields.
 */
function readPairLimits(limits: BuiltinOptions['doubleTap'] = {}) {
  const input: unknown = limits

  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('Expected tap.doubleTap settings')
  }

  return {
    interval: Object.hasOwn(limits, 'interval') ? limits.interval : undefined,
    distance: Object.hasOwn(limits, 'distance') ? limits.distance : undefined,
  }
}

/**
 * Merge only the pair window by field. An identical window must keep the
 * existing installation and its scheduled single tap.
 * @param current - Accumulated factory settings or explicit overrides.
 * @param patch - Supplied tap thresholds and matching limits.
 * @returns Updated settings or the original object for an equivalent patch.
 */
function mergeTapOptions(
  current: GestureOptionsMap['tap'],
  patch: GestureOptionsMap['tap'],
) {
  const { doubleTap, ...fields } = patch
  const next = {
    ...current,
    ...fields,
  }
  const previous = current.doubleTap ?? {}
  const limits = {
    ...previous,
  }
  const { interval, distance } = readPairLimits(doubleTap)

  if (interval !== undefined) {
    limits.interval = interval
  }

  if (distance !== undefined) {
    limits.distance = distance
  }

  if (
    limits.interval !== previous.interval
    || limits.distance !== previous.distance
  ) {
    return {
      ...next,
      doubleTap: limits,
    }
  }

  return next.minDuration === current.minDuration
    && next.maxDuration === current.maxDuration
    && next.tolerance === current.tolerance
    ? current
    : next
}

/**
 * Match taps across sessions and delay single taps until the pair window expires.
 * @param options - Tap limits and optional double tap matching criteria.
 * @returns A plugin for immediate, single and double taps.
 * @example
 * ```typescript
 * import { createTap } from 'one-touch/recognizers'
 * const clicks = createTap({ maxDuration: 200, doubleTap: { interval: 250 } })
 * ```
 */
export function createTap(options: GestureOptionsMap['tap'] = {}) {
  const events = GESTURE_EVENTS.tap

  return definePlugin({
    name: events[0],
    events,
    meta: {
      tags: ['recognizer', 'press'],
    },
    defaults: {
      ...GESTURE_DEFAULTS.tap,
      doubleTap: GESTURE_DEFAULTS.doubleTap,
    },
    mergeOptions: mergeTapOptions,
    options,
    resolveOptions(settings) {
      assertDuration(settings.minDuration, settings.maxDuration)
      assertLimits({
        tolerance: settings.tolerance,
      })

      const {
        interval = GESTURE_DEFAULTS.doubleTap.interval,
        distance = GESTURE_DEFAULTS.doubleTap.distance,
      } = settings.doubleTap

      assertDelay(interval)
      assertLimits({
        distance,
      })

      return {
        ...settings,
        doubleTap: {
          interval,
          distance,
        },
      }
    },
    setup(context) {
      return createTapHooks(context, context.options.doubleTap)
    },
  })
}

/**
 * Retain a matching candidate across normal releases until the double tap window closes.
 * @param context - Per-manager plugin services.
 * @param doubleTap - Temporal and spatial matching limits.
 * @returns Frame and reset hooks.
 */
function createTapHooks<TRaw>(
  context: PluginContext<
    'tap',
    (typeof GESTURE_EVENTS.tap)[number],
    TRaw,
    Required<BuiltinOptions['tap']>
  >,
  doubleTap: Required<BuiltinOptions['doubleTap']>,
) {
  const { emit, schedule, isEventNeeded } = context
  const [tapEvent, singleTapEvent, doubleTapEvent] = GESTURE_EVENTS.tap

  const { interval, distance: radius } = doubleTap

  let pendingTap: GestureFrame<TRaw> | undefined
  let stop: (() => void) | undefined

  /**
   * Check whether single or double tap listeners need tap matching.
   */
  const needsTapMatching = () =>
    isEventNeeded(singleTapEvent) || isEventNeeded(doubleTapEvent)

  /**
   * Match the completed tap against the pending tap.
   */
  function confirmTap(frame: GestureFrame<TRaw>) {
    const previous = pendingTap
    const isDoubleTap = isMatchingTap(previous, frame, interval, radius)

    stop?.()
    pendingTap = undefined

    if (!isDoubleTap && needsTapMatching()) {
      pendingTap = frame
      stop = schedule(interval, () => {
        pendingTap = undefined
        emit(singleTapEvent, frame)
      })

      if (previous) {
        emit(singleTapEvent, previous)
      }
    }

    emit(tapEvent, frame)

    if (isDoubleTap) {
      emit(doubleTapEvent, frame)
    }
  }

  function clearPendingTap() {
    stop?.()
    stop = undefined
    pendingTap = undefined
  }

  context.onReset(clearPendingTap)
  context.onDispose(clearPendingTap)

  return {
    ...trackTap(context, confirmTap),
    shouldPreserveOnRelease: true,
    extension: {
      /**
       * Whether a tap is waiting for the double tap interval to expire.
       */
      hasPendingTap: () => pendingTap !== undefined,
    },
  }
}

/**
 * Reject invalid contacts until the next session starts.
 * @param context - Contact cache, limits and competition controls.
 * @param confirm - Submit a qualifying tap for matching.
 * @returns Recognition hooks for the current manager.
 */
function trackTap<TRaw>(
  {
    getShared,
    onReset,
    fail,
    options: settings,
  }: PluginContext<
    'tap',
    (typeof GESTURE_EVENTS.tap)[number],
    TRaw,
    Required<BuiltinOptions['tap']>
  >,
  confirm: (frame: GestureFrame<TRaw>) => void,
): PluginHooks<TRaw> {
  const contact = getShared(createContact<TRaw>)
  const { minDuration, maxDuration, tolerance } = settings

  contact.flags.tapTolerance = tolerance

  let isRejected = false

  onReset(contact.reset)

  return {
    blockNative: {
      doubleTapZoom: true,
    },
    onStart() {
      isRejected = false
    },
    onFrame(frame) {
      const sample = contact.readPress(frame)

      if (isRejected) {
        return
      }

      if (!sample || sample.isInterrupted) {
        isRejected = true
        fail('Contact interrupted')

        return
      }

      const hasExceededTolerance = sample.offset > tolerance

      if (
        hasExceededTolerance
        || isOutsideTapDuration(frame, minDuration, maxDuration)
      ) {
        isRejected = true
        fail(getTapFailure(hasExceededTolerance))

        return
      }

      if (
        frame.isLast
        && !sample.flags.hasLongPressed
        && !sample.flags.isPanning
      ) {
        confirm(sample.event)
      }
    },
  }
}

/**
 * Identify the first exceeded tap limit.
 * @param hasExceededTolerance - Whether displacement exceeded the configured tolerance.
 * @returns Reason reported to the debug trace.
 */
function getTapFailure(hasExceededTolerance: boolean) {
  return hasExceededTolerance
    ? 'Tap movement exceeded tolerance'
    : 'Tap duration outside limits'
}
