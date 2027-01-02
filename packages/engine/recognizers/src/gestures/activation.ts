import { INPUT_TYPE } from '@one-touch/core'
import { getDistance } from '@one-touch/math'
import { definePlugin } from '@one-touch/plugin'
import type {
  GesturePlugin,
  PluginHooks,
  PluginContext,
  AdvancedOptions,
  MotionEvent,
} from '@one-touch/plugin'
import { ADVANCED_DEFAULTS, GESTURE_EVENTS } from '../constants.ts'
import { createContact } from '../shared/contact.ts'
import { assertHold, assertLimits } from '../shared/limits.ts'

/**
 * Recognize a release from filtered velocity, including short strokes.
 * @param options - Minimum release speed in input units per millisecond.
 * @returns A single-contact recognizer.
 * @example
 * ```typescript
 * import { createFlick } from 'one-touch/recognizers'
 * const flick = createFlick({ velocity: 0.6 })
 * ```
 */
export function createFlick(
  options: AdvancedOptions['flick'] = {},
): GesturePlugin<
  'flick',
  (typeof GESTURE_EVENTS.flick)[number],
  typeof ADVANCED_DEFAULTS.flick
> {
  const events = GESTURE_EVENTS.flick

  return definePlugin({
    name: events[0],
    events,
    meta: {
      tags: ['recognizer', 'activation'],
    },
    defaults: ADVANCED_DEFAULTS.flick,
    options,
    resolveOptions(settings) {
      const { velocity } = settings

      assertLimits({
        velocity,
      })

      return settings
    },
    setup({ options: settings, emit, fail, onReset }) {
      const { velocity } = settings
      const contact = createContact()

      onReset(contact.reset)

      return {
        blockNative: {
          panX: true,
          panY: true,
        },
        onFrame(frame) {
          const sample = contact.readPress(frame)

          if (!sample || sample.isInterrupted) {
            fail('Flick interrupted')
          } else if (frame.isLast) {
            const { x, y } = sample.event.releaseVelocity
            const speed = Math.hypot(x, y)

            if (speed > 0 && speed >= velocity) {
              emit(events[0], sample.event)
            } else {
              fail('Insufficient release speed')
            }
          }
        },
      }
    },
  })
}

/**
 * Emit once when a live contact reports sufficient pressure.
 * @param options - Normalized pressure threshold in (0, 1].
 * @returns A pressure recognizer.
 * @example
 * ```typescript
 * import { createForcePress } from 'one-touch/recognizers'
 * const press = createForcePress({ pressure: 0.8 })
 * ```
 */
export function createForcePress(options: AdvancedOptions['forcePress'] = {}) {
  const events = GESTURE_EVENTS.forcePress

  return definePlugin({
    name: events[0],
    events,
    meta: {
      tags: ['recognizer', 'activation'],
    },
    defaults: ADVANCED_DEFAULTS.forcePress,
    options,
    resolveOptions(settings) {
      const { pressure } = settings

      if (!Number.isFinite(pressure) || pressure <= 0 || pressure > 1) {
        throw new RangeError('Invalid pressure threshold')
      }

      return settings
    },
    setup({ options: settings, emit, fail, onReset }) {
      const { pressure } = settings
      const contact = createContact()
      let done = false

      onReset(contact.reset)

      return {
        onStart() {
          done = false
        },
        onFrame(frame) {
          if (done) {
            return
          }

          const sample = contact.readPress(frame)

          if (!sample || sample.isInterrupted || frame.isLast) {
            done = true
            fail('Pressure not reached')
          } else if ((frame.points[0]?.pressure ?? 0) >= pressure) {
            done = true
            emit(events[0], frame)
          }
        },
      }
    },
  })
}

/**
 * Emit once after a drag remains inside the stationary radius.
 * @param options - Travel threshold, stationary radius and wait in milliseconds.
 * @returns A drag-and-hold recognizer.
 * @example
 * ```typescript
 * import { createPanHold } from 'one-touch/recognizers'
 * const hold = createPanHold({ delay: 400 })
 * ```
 */
export function createPanHold(options: AdvancedOptions['panHold'] = {}) {
  const events = GESTURE_EVENTS.panHold

  return definePlugin({
    name: events[0],
    events,
    meta: {
      tags: ['recognizer', 'activation'],
    },
    defaults: ADVANCED_DEFAULTS.panHold,
    resolveOptions: resolvePanHoldLimits,
    options,
    setup: trackPanHold,
  })
}

/**
 * Resolved settings and event services for one installation.
 */
type PanHoldContext = PluginContext<
  'panHold',
  'panHold',
  unknown,
  Required<NonNullable<AdvancedOptions['panHold']>>
>

/**
 * Track panHold with state isolated to this installation.
 * @param context - Resolved limits and manager services.
 * @returns Session hooks for the recognizer.
 */
function trackPanHold(context: PanHoldContext): PluginHooks<unknown> {
  const { options: settings, emit, fail, schedule } = context
  const events = GESTURE_EVENTS.panHold
  const { delay, threshold, tolerance } = settings
  const contact = createContact()
  let latest: MotionEvent | undefined
  let anchor: MotionEvent['center'] | undefined
  let stop: (() => void) | undefined
  let done = false

  function reset() {
    stop?.()
    stop = undefined
    latest = undefined
    anchor = undefined
    contact.reset()
  }

  /**
   * Emit the hold using the latest pan sample.
   */
  function emitPanHold() {
    if (latest) {
      done = true
      emit(events[0], latest)
    }
  }

  context.onReset(reset)
  context.onDispose(reset)

  return {
    blockNative: {
      panX: true,
      panY: true,
    },
    onStart() {
      reset()
      done = false
    },
    onFrame(frame) {
      if (done) {
        return
      }

      const sample = contact.readPress(frame)

      if (!sample || sample.isInterrupted || frame.isLast) {
        reset()
        done = true
        fail('Drag hold interrupted')

        return
      }

      if (frame.type === INPUT_TYPE.move) {
        latest = sample.event

        if (
          anchor
            ? getDistance(anchor, frame.center) > tolerance
            : sample.offset >= threshold
        ) {
          stop?.()
          anchor = frame.center
          stop = schedule(delay, emitPanHold)
        }
      }
    },
  }
}

/**
 * Validate drag and timer settings before scheduling.
 * @param settings - Per-manager limits.
 * @returns Resolved hold limits.
 */
function resolvePanHoldLimits(
  settings: Required<NonNullable<AdvancedOptions['panHold']>>,
) {
  const { delay, tolerance, threshold } = settings

  assertHold(delay, tolerance)
  assertLimits({
    threshold,
  })

  return {
    delay,
    tolerance,
    threshold,
  }
}
