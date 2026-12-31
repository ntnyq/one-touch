import { INPUT_TYPE } from 'one-touch'
import type { TouchPoint } from 'one-touch'
import type { RecordingFrames, TracePlotPoint } from '../types/inspector'

/**
 * Scale all contacts uniformly into the plot.
 * @param frames - Validated recording frames.
 * @param lastFrameIndex - Last frame to include.
 * @returns Contact paths and visible points in SVG coordinates.
 */
export function buildTracePlot(
  frames: RecordingFrames,
  lastFrameIndex: number,
) {
  const allPoints = frames.flatMap(frame => [
    ...frame.points,
    ...frame.changedPoints,
  ])
  const xCoordinates = allPoints.map(point => point.x)
  const yCoordinates = allPoints.map(point => point.y)
  const minX = Math.min(...xCoordinates)
  const minY = Math.min(...yCoordinates)
  const traceWidth = Math.max(...xCoordinates) - minX
  const traceHeight = Math.max(...yCoordinates) - minY
  const scale = Math.min(
    420 / Math.max(1, traceWidth),
    140 / Math.max(1, traceHeight),
  )
  const lastPositionById = new Map<number, string>()
  const segments: string[] = []
  let activePoints: TracePlotPoint[] = []

  function project(point: TouchPoint): TracePlotPoint {
    return {
      id: point.id,
      x: 240 + (point.x - minX - traceWidth / 2) * scale,
      y: 100 + (point.y - minY - traceHeight / 2) * scale,
    }
  }

  for (const frame of frames.slice(0, lastFrameIndex + 1)) {
    activePoints = frame.points.map(project)

    for (const point of activePoints) {
      const position = `${point.x},${point.y}`
      const previousPosition = lastPositionById.get(point.id)

      if (previousPosition !== undefined) {
        segments.push(`${previousPosition} ${position}`)
      }

      lastPositionById.set(point.id, position)
    }

    const liftedPoints =
      frame.type === INPUT_TYPE.end ? frame.changedPoints : []

    for (const [contactId, previousPosition] of lastPositionById) {
      if (activePoints.some(point => point.id === contactId)) {
        continue
      }

      const lifted = liftedPoints.find(point => point.id === contactId)

      if (lifted) {
        const { x, y } = project(lifted)

        segments.push(`${previousPosition} ${x},${y}`)
      }

      lastPositionById.delete(contactId)
    }
  }

  return {
    segments,
    activePoints,
  }
}
