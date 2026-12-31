import { EDGE, defineRecognizer } from '@one-touch/plugin'
import type { AdvancedOptions } from '@one-touch/plugin'
import { ADVANCED_DEFAULTS, GESTURE_EVENTS } from '../constants.ts'
import { createContact } from '../shared/contact.ts'
import { assertLimits } from '../shared/limits.ts'
import type { MotionEvent } from '../types.ts'

/**
 * Recognize an inward swipe starting near a boundary.
 * @param options - Recognition limits in input units and milliseconds.
 * @returns A reusable recognizer.
 * @example
 * ```typescript
 * import { createEdgeSwipe } from 'one-touch/recognizers'
 * const plugin = createEdgeSwipe({ edge: 'right', boundary: 360 })
 * ```
 */
export function createEdgeSwipe(options: AdvancedOptions['edgeSwipe'] = {}) {
  const events = GESTURE_EVENTS.edgeSwipe

  return defineRecognizer({
    name: events[0],
    events,
    options,
    setup({ options: settings, emit, fail }) {
      const { edge, boundary, inset, distance, velocity, maxDuration } =
        resolveEdge(settings)
      const isHorizontalSwipe = edge === EDGE.left || edge === EDGE.right
      const sign = [EDGE.left, EDGE.top].some(side => side === edge) ? 1 : -1
      const contact = createContact()

      function isValidSwipe({ movement: { x, y }, duration }: MotionEvent) {
        const along = sign * (isHorizontalSwipe ? x : y)

        return (
          duration > 0
          && along >= distance
          && along > Math.abs(isHorizontalSwipe ? y : x)
          && along / duration >= velocity
        )
      }

      return {
        reset: contact.reset,
        onFrame(frame) {
          const sample = contact.readPress(frame)

          if (!sample || sample.isInterrupted || frame.duration > maxDuration) {
            fail('Edge swipe interrupted')

            return
          }

          if (frame.isFirst) {
            const offset =
              sign
              * ((isHorizontalSwipe ? frame.center.x : frame.center.y)
                - boundary)

            if (offset < 0 || offset > inset) {
              contact.reset()
              fail('Outside edge band')
            }

            return
          }

          if (frame.isLast) {
            if (isValidSwipe(sample.event)) {
              emit(events[0], sample.event)
            } else {
              fail('Insufficient inward motion')
            }
          }
        },
      }
    },
  })
}

/**
 * Capture validated edgeSwipe options for this installation.
 * @param settings - Effective manager overrides.
 * @returns Resolved limits and tracking policy.
 */
function resolveEdge(settings: AdvancedOptions['edgeSwipe'] | undefined) {
  const defaults = ADVANCED_DEFAULTS.edgeSwipe

  const {
    edge = defaults.edge,
    boundary = defaults.boundary,
    inset = defaults.inset,
    distance = defaults.distance,
    velocity = defaults.velocity,
    maxDuration = defaults.maxDuration,
  } = settings ?? {}

  assertLimits({
    inset,
    distance,
    velocity,
    maxDuration,
  })

  if (!Number.isFinite(boundary) || !Object.values(EDGE).includes(edge)) {
    throw new RangeError('Invalid swipe edge or boundary')
  }

  return {
    edge,
    boundary,
    inset,
    distance,
    velocity,
    maxDuration,
  }
}
