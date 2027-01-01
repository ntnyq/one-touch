import { INPUT_TYPE } from 'one-touch'
import type { TouchPoint } from 'one-touch'
import type { RecordingFrames, TracePlotPoint } from '../types/inspector'

/**
 * Measure the origin and span of one axis across all recorded contacts.
 * @param values - Coordinates along one axis.
 * @returns Minimum coordinate and distance to the maximum.
 */
function getCoordinateRange(values: number[]) {
  const min = Math.min(...values)

  return {
    min,
    span: Math.max(...values) - min,
  }
}

/**
 * Scale all contacts uniformly into the plot.
 * @param frames - Validated recording frames.
 * @param width - Available SVG width in CSS pixels.
 * @param height - Available SVG height in CSS pixels.
 * @returns Uniform scale and coordinate mapper.
 */
function createProjection(
  frames: RecordingFrames,
  width: number,
  height: number,
) {
  const allPoints = frames.flatMap(frame => [
    ...frame.points,
    ...frame.changedPoints,
  ])
  const { min: minX, span: traceWidth } = getCoordinateRange(
    allPoints.map(point => point.x),
  )
  const { min: minY, span: traceHeight } = getCoordinateRange(
    allPoints.map(point => point.y),
  )
  const scale = Math.min(
    (width * 0.82) / Math.max(1, traceWidth),
    (height * 0.62) / Math.max(1, traceHeight),
  )

  /**
   * Center a contact in the SVG using the scale shared by all frames.
   * @param point - Contact in recording coordinates.
   * @returns Plot coordinates with the original contact ID.
   */
  function projectTouchToPlot(point: TouchPoint): TracePlotPoint {
    return {
      id: point.id,
      x: width / 2 + (point.x - minX - traceWidth / 2) * scale,
      y: height / 2 + (point.y - minY - traceHeight / 2) * scale,
    }
  }

  return {
    scale,
    projectTouchToPlot,
  }
}

/**
 * Build one path and keep the end offset of each frame for playback.
 * @param frames - Validated recording frames.
 * @param width - Drawable width in CSS pixels.
 * @param height - Drawable height in CSS pixels.
 * @returns Contact paths and visible points in SVG coordinates.
 */
export function buildTracePlot(
  frames: RecordingFrames,
  width: number,
  height: number,
) {
  const { scale, projectTouchToPlot } = createProjection(frames, width, height)
  const lastPositionById = new Map<number, string>()
  const markers: TracePlotPoint[] = []
  let path = ''

  const steps = frames.map(frame => {
    const activePoints = frame.points.map(projectTouchToPlot)
    const activeIds = new Set(activePoints.map(point => point.id))
    const liftedPoints =
      frame.type === INPUT_TYPE.end
        ? frame.changedPoints
            .filter(point => !activeIds.has(point.id))
            .map(projectTouchToPlot)
        : []

    for (const point of [...activePoints, ...liftedPoints]) {
      const position = `${point.x},${point.y}`
      const previous = lastPositionById.get(point.id)

      if (previous !== undefined) {
        path += `M${previous}L${position}`
        markers.push(point)
      }

      lastPositionById.set(point.id, position)
    }

    for (const id of lastPositionById.keys()) {
      if (!activeIds.has(id)) {
        lastPositionById.delete(id)
      }
    }

    return {
      activePoints,
      liftedPoints,
      pathLength: path.length,
      markerCount: markers.length,
    }
  })

  const origin = frames[0]?.points[0]

  return {
    origin: origin && projectTouchToPlot(origin),
    scale,
    steps,
    path,
    markers,
  }
}

/**
 * Measure displacement only for recordings with a single uninterrupted contact.
 * @param frames - All recorded inputs.
 * @param index - Selected frame.
 * @returns Displacement in CSS pixels when the recording has a single contact.
 */
export function getPanMotion(frames: RecordingFrames, index: number) {
  const origin = frames[0]?.points[0]
  const frame = frames[index]
  const point = frame?.points[0] ?? frame?.changedPoints[0]

  if (
    !origin
    || !point
    || point.id !== origin.id
    || frames.some(
      (item, i) =>
        item.points.length > 1 || (i > 0 && item.type === INPUT_TYPE.start),
    )
  ) {
    return undefined
  }

  const x = point.x - origin.x
  const y = point.y - origin.y

  return {
    x,
    y,
    distance: Math.hypot(x, y),
  }
}
