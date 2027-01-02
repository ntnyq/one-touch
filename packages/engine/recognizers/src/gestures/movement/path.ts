import type { Point } from '@one-touch/core'
import { getDistance } from '@one-touch/math'
import { definePlugin } from '@one-touch/plugin'
import type {
  AdvancedOptions,
  MotionEvent,
  PluginHooks,
} from '@one-touch/plugin'
import { ADVANCED_DEFAULTS, GESTURE_EVENTS } from '../../constants.ts'
import { createContact } from '../../shared/contact.ts'
import { assertLimits } from '../../shared/limits.ts'

/**
 * Divide the stroke into equal arc lengths, with the starting point sampled separately.
 */
const RESAMPLE_SEGMENTS = 32

/**
 * Allow for floating-point rounding at the maximum angular step in radians.
 */
const ANGLE_TOLERANCE_RAD = 1e-10

/**
 * Bound retained coordinates and release work for long contacts.
 */
const MAX_POINTS = 2048

/**
 * Collect one physical stroke, including the release coordinate.
 * @param fail - Withdraw the recognizer and report the reason.
 * @param onReset - Register stroke cleanup.
 * @param match - Evaluate a completed stroke before clearing its points.
 * @returns Per-installation hooks.
 */
function trackStroke<TRaw>(
  fail: (reason: string) => void,
  onReset: (run: () => void) => void,
  match: (
    points: readonly Point[],
    length: number,
    event: MotionEvent<TRaw>,
  ) => void,
): PluginHooks<TRaw> {
  const contact = createContact<TRaw>()
  const points: Point[] = []
  let length = 0

  function reset() {
    contact.reset()
    points.length = 0
    length = 0
  }

  onReset(reset)

  return {
    blockNative: {
      panX: true,
      panY: true,
    },
    onStart: reset,
    onFrame(frame) {
      const sample = contact.readPress(frame)

      if (!sample || sample.isInterrupted) {
        reset()
        fail('Stroke interrupted')

        return
      }

      const last = points.at(-1)
      const distance = getDistance(last ?? frame.center, frame.center)

      if (distance > 0 || !last) {
        if (points.length >= MAX_POINTS) {
          reset()
          fail('Stroke point limit exceeded')

          return
        }

        points.push(frame.center)
        length += distance
      }

      if (frame.isLast) {
        if (isValidLength(length)) {
          match(points, length, sample.event)
        } else {
          fail('Invalid stroke length')
        }

        reset()
      }
    },
  }
}

/**
 * Recognize one near-circular turn from any starting angle.
 * @param options - Radius in input units and relative tolerances.
 * @returns A plugin emitting circle on release.
 * @example
 * ```typescript
 * import { createCircle } from 'one-touch/recognizers'
 * const circle = createCircle({ minRadius: 20 })
 * ```
 */
export function createCircle(options: AdvancedOptions['circle'] = {}) {
  const events = GESTURE_EVENTS.circle

  return definePlugin({
    name: events[0],
    events,
    meta: {
      tags: ['recognizer', 'movement'],
    },
    defaults: ADVANCED_DEFAULTS.circle,
    options,
    resolveOptions(settings) {
      const { minRadius, maxGap, maxDeviation } = settings

      assertLimits({
        minRadius,
        maxGap,
        maxDeviation,
      })

      return settings
    },
    setup({ options: settings, emit, fail, onReset }) {
      const { minRadius, maxGap, maxDeviation } = settings

      return trackStroke(fail, onReset, (points, _length, event) => {
        const { circleCenter, radius } = measureCircle(points)
        const first = points[0]
        const last = points.at(-1)

        if (
          !first
          || !last
          || radius < minRadius
          || getDistance(first, last) > maxGap * radius
        ) {
          fail('Circle too small or open')

          return
        }

        const clockwise = getTurnDirection(
          points,
          circleCenter,
          radius,
          maxDeviation,
        )

        if (clockwise === undefined) {
          fail('Expected one circular turn')

          return
        }

        emit(events[0], {
          ...event,
          circleCenter,
          radius,
          clockwise,
        })
      })
    },
  })
}

/**
 * Estimate the circle independently of drawing speed.
 * @param points - Nonempty stroke.
 * @returns Bounds center and mean half-extent.
 */
function measureCircle(points: readonly Point[]) {
  let left = Infinity
  let top = Infinity
  let right = -Infinity
  let bottom = -Infinity

  for (const { x, y } of points) {
    left = Math.min(left, x)
    right = Math.max(right, x)
    top = Math.min(top, y)
    bottom = Math.max(bottom, y)
  }

  return {
    circleCenter: {
      x: (left + right) / 2,
      y: (top + bottom) / 2,
    },
    radius: (right - left + (bottom - top)) / 4,
  }
}

/**
 * Match one ordered polyline up to translation and uniform scaling.
 * @param options - Reference vertices and acceptance thresholds.
 * @returns A plugin emitting pathGesture on release.
 * @example
 * ```typescript
 * import { createPathGesture } from 'one-touch/recognizers'
 * const right = createPathGesture({ template: [{ x: 0, y: 0 }, { x: 1, y: 0 }] })
 * ```
 */
export function createPathGesture(
  options: NonNullable<AdvancedOptions['pathGesture']>,
) {
  const events = GESTURE_EVENTS.pathGesture

  return definePlugin({
    name: events[0],
    events,
    meta: {
      tags: ['recognizer', 'movement'],
    },
    defaults: ADVANCED_DEFAULTS.pathGesture,
    options,
    resolveOptions: resolvePathOptions,
    setup({ options: settings, emit, fail, onReset }) {
      const { minLength, maxError, reference } = settings

      return trackStroke(fail, onReset, (points, pathLength, event) => {
        if (pathLength < minLength) {
          fail('Path too short')

          return
        }

        const samples = normalizePath(points, pathLength)
        let total = 0

        for (const [index, point] of samples.entries()) {
          const target = reference[index]

          if (!target) {
            fail('Invalid path sample')

            return
          }

          total += getDistance(point, target) ** 2
        }

        const error = Math.sqrt(total / samples.length)

        if (error <= maxError) {
          emit(events[0], {
            ...event,
            pathLength,
            error,
          })
        } else {
          fail('Path error exceeded limit')
        }
      })
    },
  })
}

/**
 * Sample 32 equal arc intervals including both endpoints, preserving orientation.
 * @param points - Ordered vertices, possibly repeated.
 * @param length - Positive finite total travel.
 * @returns Unit-length samples relative to the first vertex.
 */
function normalizePath(points: readonly Point[], length: number) {
  const origin = points[0]

  if (!origin) {
    return []
  }

  const samples: Point[] = [
    {
      x: 0,
      y: 0,
    },
  ]
  let offset = 0

  for (let index = 1; index < points.length; index++) {
    const start = points[index - 1]
    const end = points[index]

    if (!start || !end) {
      continue
    }

    const distance = getDistance(start, end)

    if (!distance) {
      continue
    }

    const next = offset + distance

    while (
      samples.length <= RESAMPLE_SEGMENTS
      && length * (samples.length / RESAMPLE_SEGMENTS) <= next
    ) {
      const ratio =
        (length * (samples.length / RESAMPLE_SEGMENTS) - offset) / distance

      samples.push({
        x: (start.x - origin.x + ratio * (end.x - start.x)) / length,
        y: (start.y - origin.y + ratio * (end.y - start.y)) / length,
      })
    }

    offset = next
  }

  return samples
}

/**
 * Validate and measure the reference once per installation.
 * @param template - Ordered input vertices.
 * @returns Finite positive arc length.
 */
function measureTemplate(template: readonly Point[]) {
  let length = 0
  let previous: Point | undefined

  for (const point of template as readonly (Point | undefined)[]) {
    if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) {
      throw new RangeError('Expected finite template coordinates')
    }

    if (previous) {
      length += getDistance(previous, point)
    }

    previous = point
  }

  if (!isValidLength(length)) {
    throw new RangeError('Invalid template length')
  }

  return length
}

/**
 * Exclude stationary strokes and coordinate overflow.
 * @param length - Total arc length.
 * @returns Whether the length can normalize a stroke.
 */
function isValidLength(length: number) {
  return length > 0 && Number.isFinite(length)
}

/**
 * Check radial consistency, angular coverage and backtracking.
 * @param points - Ordered stroke.
 * @param circleCenter - Estimated center.
 * @param radius - Estimated radius.
 * @param maxDeviation - Allowed relative radial error.
 * @returns Clockwise flag or undefined for an invalid turn.
 */
function getTurnDirection(
  points: readonly Point[],
  circleCenter: Point,
  radius: number,
  maxDeviation: number,
) {
  let turn = 0
  let travel = 0
  let previous: number | undefined

  for (const point of points) {
    const angle = Math.atan2(point.y - circleCenter.y, point.x - circleCenter.x)
    const delta = angle - (previous ?? angle)
    // Wrap at ±π and reject chords skipping more than a sixth of a turn.
    const step = Math.atan2(Math.sin(delta), Math.cos(delta))

    if (
      Math.abs(step) > Math.PI / 3 + ANGLE_TOLERANCE_RAD
      || Math.abs(getDistance(point, circleCenter) - radius)
        > maxDeviation * radius
    ) {
      return undefined
    }

    turn += step
    travel += Math.abs(step)
    previous = angle
  }

  // Require one turn within 45 degrees and at most 15 degrees of backtracking.
  if (
    Math.abs(Math.abs(turn) - 2 * Math.PI) > Math.PI / 4
    || travel - Math.abs(turn) > Math.PI / 6
  ) {
    return undefined
  }

  return turn > 0
}

/**
 * Normalize the reference stroke once for every installation.
 * @param settings - Template vertices and matching limits.
 * @returns Normalized reference and comparison thresholds.
 */
function resolvePathOptions(
  settings: Required<NonNullable<AdvancedOptions['pathGesture']>>,
) {
  const { template, minLength, maxError } = settings

  assertLimits({
    minLength,
    maxError,
  })

  if (
    !Array.isArray(template)
    || template.length < 2
    || template.length > MAX_POINTS
  ) {
    throw new RangeError('Expected 2 to 2048 template points')
  }

  const length = measureTemplate(template)
  const reference = normalizePath(template, length)

  return {
    minLength,
    maxError,
    reference,
  }
}
