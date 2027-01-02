import type { GestureFrame } from '@one-touch/core'
import { INPUT_TYPE } from '@one-touch/core'
import { EDGE, definePlugin } from '@one-touch/plugin'
import type {
  AdvancedOptions,
  PluginContext,
  PluginHooks,
} from '@one-touch/plugin'
import {
  ADVANCED_DEFAULTS,
  GESTURE_EVENTS,
  PHASE_INDEX,
} from '../../constants.ts'
import { createContact } from '../../shared/contact.ts'
import { assertLimits } from '../../shared/limits.ts'
import type { MotionEvent } from '../../types.ts'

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

  return definePlugin({
    name: events[0],
    events,
    meta: {
      tags: ['recognizer', 'movement'],
    },
    defaults: ADVANCED_DEFAULTS.edgeSwipe,
    resolveOptions: resolveEdgeSwipeOptions,
    options,
    apply(frame, settings) {
      return containsEdgePoint(settings, frame.center.x, frame.center.y)
    },
    setup: trackEdgeSwipe,
  })
}

/**
 * Resolved settings and event services for one installation.
 */
type EdgeSwipeContext = PluginContext<
  'edgeSwipe',
  'edgeSwipe',
  unknown,
  Required<NonNullable<AdvancedOptions['edgeSwipe']>>
>

/**
 * Track edgeSwipe with state isolated to this installation.
 * @param context - Resolved limits and manager services.
 * @returns Session hooks for the recognizer.
 */
function trackEdgeSwipe({
  options: settings,
  emit,
  fail,
  onReset,
}: EdgeSwipeContext): PluginHooks<unknown> {
  const events = GESTURE_EVENTS.edgeSwipe
  const { edge, distance, velocity, maxDuration } = settings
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

  /**
   * Keep tracking contact changes until the final release.
   * @param frame - Current input including additional contacts.
   * @returns Motion for a valid stroke.
   */
  function readStroke(frame: GestureFrame) {
    const sample = contact.readPress(frame)

    if (!sample || sample.isInterrupted || frame.duration > maxDuration) {
      fail('Edge swipe interrupted')

      return undefined
    }

    return sample.event
  }

  onReset(contact.reset)

  return {
    blockNative: {
      panX: isHorizontalSwipe,
      panY: !isHorizontalSwipe,
    },
    onStart: readStroke,
    onMove: readStroke,
    onFrame(frame) {
      // Additional contacts and partial lifts have no session phase hook.
      if (!frame.isFirst && !frame.isLast && frame.type !== INPUT_TYPE.move) {
        readStroke(frame)
      }
    },
    onCancel() {
      fail('Edge swipe interrupted')
    },
    onEnd(frame) {
      const event = readStroke(frame)

      if (event) {
        if (isValidSwipe(event)) {
          emit(events[0], event)
        } else {
          fail('Insufficient inward motion')
        }
      }
    },
  }
}

/**
 * Measure the first contact along the inward normal of the selected edge.
 * @param settings - Validated boundary and activation width.
 * @param x - Initial horizontal coordinate.
 * @param y - Initial vertical coordinate.
 * @returns Whether the center lies inside the inclusive edge band.
 */
function containsEdgePoint(
  {
    edge,
    boundary,
    inset,
  }: Pick<EdgeSwipeContext['options'], 'edge' | 'boundary' | 'inset'>,
  x: number,
  y: number,
) {
  const coordinate = edge === EDGE.left || edge === EDGE.right ? x : y
  const offset =
    edge === EDGE.left || edge === EDGE.top
      ? coordinate - boundary
      : boundary - coordinate

  return offset >= 0 && offset <= inset
}

/**
 * Capture validated edgeSwipe options for this installation.
 * @param settings - Effective manager overrides.
 * @returns Resolved limits and tracking policy.
 */
function resolveEdgeSwipeOptions(
  settings: Required<NonNullable<AdvancedOptions['edgeSwipe']>>,
) {
  const { edge, boundary, inset, distance, velocity, maxDuration } = settings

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

/**
 * Start a drag inside a boundary strip and track it until release.
 * @param options - Edge, boundary coordinate, strip width and activation distance.
 * @returns An inward edge pan recognizer.
 * @example
 * ```typescript
 * import { createEdgePan } from 'one-touch/recognizers'
 * const pan = createEdgePan({ edge: 'bottom', boundary: 640 })
 * ```
 */
export function createEdgePan(options: AdvancedOptions['edgePan'] = {}) {
  const events = GESTURE_EVENTS.edgePan

  return definePlugin({
    name: events[PHASE_INDEX.update],
    events,
    meta: {
      tags: ['recognizer', 'movement'],
    },
    defaults: ADVANCED_DEFAULTS.edgePan,
    resolveOptions: createEdgePanPolicy,
    options,
    apply: (frame, edge) => edge.contains(frame.center),
    setup: trackEdgePan,
  })
}

/**
 * Emit the four drag phases for a single physical contact.
 * @param context - Manager services for the current edge.
 * @returns Hooks for the current surface.
 */
function trackEdgePan<TRaw>({
  options: edge,
  emit,
  fail,
  onReset,
}: PluginContext<
  'edgePan',
  (typeof GESTURE_EVENTS.edgePan)[number],
  TRaw,
  ReturnType<typeof createEdgePanPolicy>
>): PluginHooks<TRaw> {
  const events = GESTURE_EVENTS.edgePan
  const contact = createContact<TRaw>()
  let active = false
  let rejected = false

  /**
   * Evaluate edge pan activation and progress on movement.
   */
  function handleEdgePanMove(event: MotionEvent<TRaw>) {
    if (event.type !== INPUT_TYPE.move) {
      return
    }

    if (!active && edge.accepts(event.movement)) {
      active = true
      emit(events[PHASE_INDEX.start], event)
    }

    if (active) {
      emit(events[PHASE_INDEX.update], event)
    }
  }

  onReset(contact.reset)

  return {
    blockNative: {
      panX: edge.horizontal,
      panY: !edge.horizontal,
    },
    onStart() {
      active = false
      rejected = false
    },
    onFrame(frame) {
      if (rejected) {
        return
      }

      const sample = contact.readPress(frame)

      if (!sample || sample.isInterrupted || frame.isLast) {
        if (active && sample) {
          active = false
          rejected = true
          emit(
            events[sample.isInterrupted ? PHASE_INDEX.cancel : PHASE_INDEX.end],
            sample.event,
          )
        } else {
          rejected = true
          fail('Invalid edge pan start or interruption')
        }

        return
      }

      handleEdgePanMove(sample.event)
    },
  }
}

/**
 * Resolve the inward normal and activation band in input coordinates.
 * @param settings - Boundary and motion limits.
 * @returns Predicates for the press position and subsequent displacement.
 */
function createEdgePanPolicy(
  settings: Required<NonNullable<AdvancedOptions['edgePan']>>,
) {
  const { edge, boundary, inset, threshold } = settings

  assertLimits({
    threshold,
    inset,
  })

  if (!Number.isFinite(boundary) || !Object.values(EDGE).includes(edge)) {
    throw new RangeError('Invalid pan edge or boundary')
  }

  const horizontal = edge === EDGE.left || edge === EDGE.right
  const sign = [EDGE.left, EDGE.top].some(side => side === edge) ? 1 : -1

  return {
    horizontal,
    contains({ x, y }: MotionEvent['center']) {
      return containsEdgePoint(settings, x, y)
    },
    accepts({ x, y }: MotionEvent['movement']) {
      const along = sign * (horizontal ? x : y)

      return along >= threshold && along > Math.abs(horizontal ? y : x)
    },
  }
}
