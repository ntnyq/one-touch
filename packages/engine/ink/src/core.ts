import { getDistance, lerp } from '@one-touch/math'
import type { Point } from '@one-touch/math'
import { smoothPath } from '@one-touch/path'

/**
 * Brush defaults in scene units and milliseconds.
 */
const DEFAULTS = {
  /**
   * Diameter at zero pressure.
   */
  minWidth: 1,
  /**
   * Diameter at full pressure and rest.
   */
  maxWidth: 6,
  /**
   * Speed in units/ms that halves pressure response.
   */
  speedScale: 1,
  /**
   * Pressure for devices without pressure data.
   */
  pressure: 0.5,
  /**
   * Length of each tapered end in scene units.
   */
  taper: 0,
  /**
   * Suppress isolated positional noise.
   */
  smooth: true,
}
/**
 * Number of straight edges approximating a semicircular cap.
 */
const CAP_SEGMENTS = 12

/**
 * A pen observation in local coordinates.
 */
export interface InkSample extends Point {
  /**
   * Nondecreasing timestamp in milliseconds.
   */
  readonly time: number
  /**
   * Normalized pen pressure between zero and one.
   * @default 0.5
   */
  readonly pressure?: number
}
/**
 * Filtered centerline sample with a resolved diameter.
 */
export interface StrokePoint extends Point {
  /**
   * Original timestamp in milliseconds.
   */
  readonly time: number
  /**
   * Nonnegative diameter in scene units.
   */
  readonly width: number
}
/**
 * Width response and centerline processing.
 */
export interface BrushOptions {
  /**
   * Minimum diameter before tapering.
   * @default 1
   */
  readonly minWidth?: number
  /**
   * Maximum diameter.
   * @default 6
   */
  readonly maxWidth?: number
  /**
   * Positive half-response speed in units/ms.
   * @default 1
   */
  readonly speedScale?: number
  /**
   * Distance to fade in and out at the stroke ends.
   * @default 0
   */
  readonly taper?: number
  /**
   * Apply a triangular position filter.
   * @default true
   */
  readonly smooth?: boolean
}

/**
 * Reject invalid positions and timestamps before interpolation.
 * @param samples - Pen or centerline samples in nondecreasing time order.
 * @throws RangeError for nonfinite coordinates or times, decreasing times or invalid widths.
 */
function validate(samples: readonly (InkSample | StrokePoint)[]) {
  let last = -Infinity

  for (const point of samples) {
    if (
      ![point.x, point.y, point.time].every(Number.isFinite)
      || point.time < last
    ) {
      throw new RangeError('Invalid pen sample or timestamp')
    }

    if (
      'width' in point
      && (!Number.isFinite(point.width) || point.width < 0)
    ) {
      throw new RangeError('Invalid diameter')
    }

    last = point.time
  }
}

/**
 * Resolve and validate brush parameters before processing samples.
 * @param options - Overrides for the default brush.
 * @returns Width limits, half-response speed and taper length.
 */
function resolveBrush(options: BrushOptions) {
  const {
    minWidth = DEFAULTS.minWidth,
    maxWidth = DEFAULTS.maxWidth,
    speedScale = DEFAULTS.speedScale,
    taper = DEFAULTS.taper,
  } = options

  if (
    ![minWidth, maxWidth, speedScale, taper].every(Number.isFinite)
    || minWidth < 0
    || maxWidth < minWidth
    || speedScale <= 0
    || taper < 0
  ) {
    throw new RangeError('Invalid brush settings')
  }

  return {
    minWidth,
    maxWidth,
    speedScale,
    taper,
  }
}

/**
 * Convert timed pen input to a pressure and velocity sensitive centerline.
 * @param samples - Observations ordered by timestamp.
 * @param options - Diameter, smoothing and taper settings.
 * @returns Timed centerline points, including interpolated taper boundaries when needed.
 * @throws RangeError for invalid brush settings, sample geometry, timestamps or pressure.
 * @example
 * ```typescript
 * import { createStroke } from '@one-touch/ink'
 * createStroke([{x:0,y:0,time:0,pressure:1}])[0]?.width // 6
 * ```
 */
export function createStroke(
  samples: readonly InkSample[],
  options: BrushOptions = {},
): StrokePoint[] {
  const { minWidth, maxWidth, speedScale, taper } = resolveBrush(options)

  validate(samples)
  const points =
    (options.smooth ?? DEFAULTS.smooth) ? smoothPath(samples) : samples
  let distance = 0
  const measured = samples.map((sample, i) => {
    const point = points[i] ?? sample
    const pressure = sample.pressure ?? DEFAULTS.pressure

    if (!(pressure >= 0 && pressure <= 1)) {
      throw new RangeError('Invalid pressure')
    }

    const previous = samples[i - 1]
    const duration = previous ? sample.time - previous.time : 0
    const length = getDistance(points[i - 1] ?? point, point)

    distance += length
    const speed = duration > 0 ? length / duration : 0
    const width = lerp(minWidth, maxWidth, pressure / (1 + speed / speedScale))

    return {
      x: point.x,
      y: point.y,
      time: sample.time,
      width,
      at: distance,
    }
  })

  if (taper > 0 && distance > 0) {
    // Sparse strokes need vertices where each fade meets the full-width segment.
    const start = Math.min(taper, distance / 2)

    insertTaperPoint(measured, start)
    insertTaperPoint(measured, distance - start)
  }

  return measured.map(({ x, y, time, width, at }) => ({
    x,
    y,
    time,
    width:
      width
      * (taper > 0 && distance > 0
        ? Math.min(1, at / taper, (distance - at) / taper)
        : 1),
  }))
}

/**
 * Insert a taper boundary inside a segment without duplicating an existing vertex.
 * @param points - Centerline updated in place, ordered by cumulative distance.
 * @param at - Distance from the stroke start in scene units.
 */
function insertTaperPoint(
  points: (StrokePoint & { at: number })[],
  at: number,
) {
  const index = points.findIndex(point => point.at >= at)
  const before = points[index - 1]
  const after = points[index]

  if (!before || !after || after.at === at) {
    return
  }

  const ratio = (at - before.at) / (after.at - before.at)

  points.splice(index, 0, {
    x: lerp(before.x, after.x, ratio),
    y: lerp(before.y, after.y, ratio),
    time: lerp(before.time, after.time, ratio),
    width: lerp(before.width, after.width, ratio),
    at,
  })
}

/**
 * Offset a sample by its local radius along a unit normal.
 * @param point - Center and diameter of the pen tip.
 * @param angle - Normal direction in radians from the positive x-axis.
 * @returns A point on the pen tip circumference.
 */
function edge(point: StrokePoint, angle: number): Point {
  return {
    x: point.x + (Math.cos(angle) * point.width) / 2,
    y: point.y + (Math.sin(angle) * point.width) / 2,
  }
}

/**
 * Trace a clockwise half circle including its first endpoint.
 * @param point - Centerline endpoint and cap diameter.
 * @param start - Initial angle in radians.
 * @returns Cap vertices excluding the endpoint shared with the next edge.
 */
function cap(point: StrokePoint, start: number) {
  return Array.from(
    {
      length: CAP_SEGMENTS,
    },
    (_, i) => edge(point, start + (Math.PI * i) / CAP_SEGMENTS),
  )
}

/**
 * Retain the largest diameter at each stationary pen position.
 * @param stroke - Centerline in drawing order.
 * @returns One widest sample per consecutive run of identical coordinates.
 */
function mergeCoincidentPoints(stroke: readonly StrokePoint[]) {
  const points: StrokePoint[] = []

  for (const point of stroke) {
    const last = points.at(-1)

    if (last && last.x === point.x && last.y === point.y) {
      if (point.width > last.width) {
        points[points.length - 1] = point
      }
    } else {
      points.push(point)
    }
  }

  return points
}

/**
 * Trace one side of the stroke and its final semicircle.
 * @param points - Distinct consecutive samples in traversal order.
 * @returns Boundary vertices with round outer joins.
 */
function traceStrokeSide(points: readonly StrokePoint[]): Point[] {
  const side: Point[] = []
  let incoming = 0

  for (const [i, point] of points.entries()) {
    const next = points[i + 1]

    if (!next) {
      side.push(...cap(point, incoming))
      break
    }

    const outgoing =
      Math.atan2(next.y - point.y, next.x - point.x) - Math.PI / 2

    if (i === 0) {
      incoming = outgoing
    }

    // Treat a full reversal as an outer semicircle in both traversal directions.
    let turn = outgoing - incoming

    if (turn <= -Math.PI) {
      turn += 2 * Math.PI
    } else if (turn > Math.PI) {
      turn -= 2 * Math.PI
    }

    if (turn > 0) {
      const steps = Math.ceil((turn * CAP_SEGMENTS) / Math.PI)

      for (let step = 0; step < steps; step++) {
        side.push(edge(point, incoming + (turn * step) / steps))
      }
    } else if (turn < 0) {
      // Return through the center so adjacent segments overlap with the same winding.
      side.push(edge(point, incoming), {
        x: point.x,
        y: point.y,
      })
    }

    side.push(edge(point, outgoing))
    incoming = outgoing
  }

  return side
}

/**
 * Build a polygon with round caps and round joins.
 * @param stroke - Timed centerline with diameters.
 * @returns Vertices for a closed, nonzero fill.
 * @example
 * ```typescript
 * import { getStrokeOutline } from '@one-touch/ink'
 * getStrokeOutline([{x:0,y:0,time:0,width:4}]) // disk
 * ```
 */
export function getStrokeOutline(stroke: readonly StrokePoint[]): Point[] {
  validate(stroke)
  const points = mergeCoincidentPoints(stroke)

  const first = points[0]

  if (first && points.length === 1) {
    return [...cap(first, 0), ...cap(first, Math.PI)]
  }

  return [...traceStrokeSide(points), ...traceStrokeSide(points.toReversed())]
}

/**
 * Test a circular eraser against the filled outline and its boundary.
 * @param stroke - Stroke to test.
 * @param center - Eraser center in stroke coordinates.
 * @param radius - Nonnegative eraser radius in scene units.
 * @returns Whether the eraser touches or overlaps the stroke. An empty stroke never matches.
 * @example
 * ```typescript
 * import { hitTestStroke } from '@one-touch/ink'
 * hitTestStroke([{x:0,y:0,time:0,width:4}],{x:3,y:0},1) // true
 * ```
 */
export function hitTestStroke(
  stroke: readonly StrokePoint[],
  center: Point,
  radius = 0,
) {
  if (![center.x, center.y, radius].every(Number.isFinite) || radius < 0) {
    throw new RangeError('Invalid eraser')
  }

  const polygon = getStrokeOutline(stroke)
  let a = polygon.at(-1)

  if (!a) {
    return false
  }

  let winding = 0

  for (const b of polygon) {
    const dx = b.x - a.x
    const dy = b.y - a.y
    const squared = dx * dx + dy * dy
    const t = squared
      ? Math.max(
          0,
          Math.min(
            1,
            ((center.x - a.x) * dx + (center.y - a.y) * dy) / squared,
          ),
        )
      : 0

    if (
      Math.hypot(center.x - a.x - t * dx, center.y - a.y - t * dy) <= radius
    ) {
      return true
    }

    // Count each vertex once by using a half-open vertical interval.
    if (
      a.y > center.y !== b.y > center.y
      && center.x < a.x + ((center.y - a.y) * dx) / dy
    ) {
      winding += Math.sign(dy)
    }

    a = b
  }

  return winding !== 0
}

/**
 * Replay a stroke up to an interpolated pen position.
 * @param stroke - Completed centerline.
 * @param elapsed - Nonnegative milliseconds since the first sample.
 * @returns Samples through the requested time, interpolating position and width between samples.
 * @example
 * ```typescript
 * import { replayStroke } from '@one-touch/ink'
 * replayStroke([{x:0,y:0,time:30,width:2}],0) // first point
 * ```
 */
export function replayStroke(
  stroke: readonly StrokePoint[],
  elapsed: number,
): StrokePoint[] {
  validate(stroke)

  if (!Number.isFinite(elapsed) || elapsed < 0) {
    throw new RangeError('Invalid elapsed time')
  }

  const time = (stroke[0]?.time ?? 0) + elapsed
  const result: StrokePoint[] = []

  for (const point of stroke) {
    if (point.time <= time) {
      result.push(point)
      continue
    }

    const a = result.at(-1)

    if (a && a.time < time) {
      const t = (time - a.time) / (point.time - a.time)

      result.push({
        time,
        x: lerp(a.x, point.x, t),
        y: lerp(a.y, point.y, t),
        width: lerp(a.width, point.width, t),
      })
    }

    break
  }

  return result
}
