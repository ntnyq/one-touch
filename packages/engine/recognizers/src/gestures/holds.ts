import { INPUT_TYPE } from '@one-touch/core'
import { defineRecognizer } from '@one-touch/plugin'
import type { AdvancedOptions, PluginHooks } from '@one-touch/plugin'
import { ADVANCED_DEFAULTS, GESTURE_EVENTS, PHASE_INDEX } from '../constants.ts'
import { createContact } from '../shared/contact.ts'
import { assertHold } from '../shared/limits.ts'
import type { MotionEvent } from '../types.ts'

/**
 * Begin dragging when the hold timer fires.
 * @param options - Recognition limits in input units and milliseconds.
 * @returns A reusable recognizer.
 * @example
 * ```typescript
 * import { createLongPressPan } from 'one-touch/recognizers'
 * const plugin = createLongPressPan({ delay: 350 })
 * ```
 */
export function createLongPressPan(
  options: AdvancedOptions['longPressPan'] = {},
) {
  const events = GESTURE_EVENTS.longPressPan

  return defineRecognizer({
    name: events[PHASE_INDEX.update],
    events,
    options,
    setup({ options: settings, emit, fail, schedule }) {
      const defaults = ADVANCED_DEFAULTS.longPressPan

      const { delay = defaults.delay, tolerance = defaults.tolerance } =
        settings ?? {}

      assertHold(delay, tolerance)
      let isActive = false

      return trackHold(tolerance, {
        start(latest) {
          isActive = false

          return schedule(delay, () => {
            const event = latest()

            if (event) {
              isActive = true
              emit(events[PHASE_INDEX.start], event)
            }
          })
        },
        move(event) {
          emit(events[PHASE_INDEX.update], event)
        },
        finish(event, shouldCancel) {
          if (isActive && event) {
            emit(
              shouldCancel
                ? events[PHASE_INDEX.cancel]
                : events[PHASE_INDEX.end],
              event,
            )
          } else {
            fail('Hold interrupted')
          }
        },
        isDragging: () => isActive,
      })
    },
  })
}

/**
 * Repeat while a single contact stays within tolerance.
 * @param options - Recognition limits in input units and milliseconds.
 * @returns A reusable recognizer.
 * @example
 * ```typescript
 * import { createPressRepeat } from 'one-touch/recognizers'
 * const plugin = createPressRepeat({ interval: 80 })
 * ```
 */
export function createPressRepeat(
  options: AdvancedOptions['pressRepeat'] = {},
) {
  const events = GESTURE_EVENTS.pressRepeat

  return defineRecognizer({
    name: events[0],
    events,
    options,
    setup({ options: settings, emit, fail, schedule }) {
      const defaults = ADVANCED_DEFAULTS.pressRepeat

      const {
        delay = defaults.delay,
        tolerance = defaults.tolerance,
        interval = defaults.interval,
      } = settings ?? {}

      assertHold(delay, tolerance)

      if (!Number.isFinite(interval) || interval <= 0) {
        throw new RangeError('Expected a positive repeat interval')
      }

      let hasRepeated = false

      return trackHold(tolerance, {
        isDragging: () => false,
        start(read) {
          hasRepeated = false
          let stop = schedule(delay, tick)

          function tick() {
            const event = read()

            if (event) {
              hasRepeated = true
              stop = schedule(interval, tick)
              emit(events[0], event)
            }
          }

          return () => stop()
        },
        finish() {
          if (!hasRepeated) {
            fail('Repeat interrupted')
          }
        },
      })
    },
  })
}

/**
 * Track the latest contact until release or excessive pre-activation motion.
 * @param tolerance - Maximum displacement while waiting.
 * @param hooks - Timer and lifecycle handlers.
 * @returns Per-instance frame hooks.
 */
function trackHold(
  tolerance: number,
  hooks: {
    start: (read: () => MotionEvent | undefined) => () => void
    isDragging: () => boolean
    move?: (event: MotionEvent) => void
    finish: (event: MotionEvent | undefined, shouldCancel: boolean) => void
  },
): PluginHooks<unknown> {
  const contact = createContact()
  let stop: (() => void) | undefined

  function reset() {
    stop?.()
    stop = undefined
    latest = undefined
    contact.reset()
  }

  let latest: MotionEvent | undefined

  return {
    reset,
    onFrame(frame) {
      const sample = contact.readPress(frame)

      if (!sample) {
        hooks.finish(undefined, true)

        return
      }

      latest = sample.event

      if (frame.isFirst) {
        stop = hooks.start(() => latest)
      }

      const shouldCancel =
        sample.isInterrupted
        || (!hooks.isDragging() && sample.offset > tolerance)

      if (shouldCancel || frame.isLast) {
        reset()
        hooks.finish(sample.event, shouldCancel)
      } else if (frame.type === INPUT_TYPE.move && hooks.isDragging()) {
        hooks.move?.(latest)
      }
    },
  }
}
